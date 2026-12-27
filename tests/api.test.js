const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const Jimp = require('jimp');
const app = require('../src/index');

const root = path.join(__dirname, '..');
const uploadDir = path.join(root, 'uploads');

let server;
let pngBuffer;

const listUploads = () => (fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).sort() : []);

// Uses http directly because the project supports Node versions without fetch
function post(url, headers, body) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            port: server.address().port,
            path: url,
            method: 'POST',
            headers: { ...headers, 'Content-Length': Buffer.byteLength(body) }
        }, res => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => resolve({
                status: res.statusCode,
                body: JSON.parse(Buffer.concat(chunks).toString())
            }));
        });
        req.on('error', reject);
        req.end(body);
    });
}

const postJson = (url, data) =>
    post(url, { 'Content-Type': 'application/json' }, JSON.stringify(data));

function postImage(url, content) {
    const boundary = 'test-boundary';
    const body = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="floorplan"; filename="plan.png"\r\nContent-Type: image/png\r\n\r\n`),
        content,
        Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);
    return post(url, { 'Content-Type': `multipart/form-data; boundary=${boundary}` }, body);
}

beforeAll(async () => {
    for (const method of ['log', 'warn', 'error']) {
        jest.spyOn(console, method).mockImplementation(() => {});
    }

    // White room with a dark wall outline
    const image = new Jimp(120, 120, 0xffffffff);
    image.scan(20, 20, 80, 80, (x, y) => {
        if (x < 24 || x > 95 || y < 24 || y > 95) {
            image.setPixelColor(0x000000ff, x, y);
        }
    });
    pngBuffer = await image.getBufferAsync(Jimp.MIME_PNG);

    await new Promise(resolve => { server = app.listen(0, resolve); });
});

afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
    jest.restoreAllMocks();
});

describe('POST /api/analyze/base64', () => {
    test('analyzes a data URL image and echoes the filename', async () => {
        const res = await postJson('/api/analyze/base64', {
            imageData: `data:image/png;base64,${pngBuffer.toString('base64')}`,
            filename: 'plan.png'
        });

        expect(res.status).toBe(200);
        expect(res.body.originalFilename).toBe('plan.png');
        expect(res.body.results.metadata.imageSize).toEqual({ width: 120, height: 120 });
        expect(res.body.results.rooms.count).toBeGreaterThan(0);
    });

    test('never writes to a path taken from the filename', async () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'floorplan-'));
        try {
            // Resolved from the old temp folder, with "x" absorbing its name prefix
            const target = path.join(dir, 'escaped.png');
            const relative = path.relative(path.join(root, 'temp'), target);
            fs.mkdirSync(path.join(root, 'temp'), { recursive: true });

            await postJson('/api/analyze/base64', {
                imageData: Buffer.from('not an image').toString('base64'),
                filename: `x/../${relative}`
            });

            expect(fs.existsSync(target)).toBe(false);
            expect(fs.readdirSync(path.join(root, 'temp'))).toEqual([]);
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
            fs.rmSync(path.join(root, 'temp'), { recursive: true, force: true });
        }
    });

    test.each([
        ['missing', undefined],
        ['not a string', { nested: true }]
    ])('returns 400 when imageData is %s', async (_, imageData) => {
        const res = await postJson('/api/analyze/base64', { imageData });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });
});

describe('uploaded files', () => {
    const routes = [
        '/api/analyze',
        '/api/analyze/corners',
        '/api/analyze/walls',
        '/api/analyze/rooms',
        '/api/analyze/flats'
    ];

    test.each(routes)('%s removes the upload after success', async route => {
        const before = listUploads();
        const res = await postImage(route, pngBuffer);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(listUploads()).toEqual(before);
    });

    test.each(routes)('%s removes the upload when analysis fails', async route => {
        const before = listUploads();
        const res = await postImage(route, Buffer.from('not an image'));

        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
        expect(listUploads()).toEqual(before);
    });
});
