const Jimp = require('jimp');
const FloorplanScanner = require('../src/FloorplanScanner');

const WIDTH = 500;
const HEIGHT = 400;

let scanner;
let imageMatrix;

beforeAll(async () => {
    for (const method of ['log', 'warn', 'error']) {
        jest.spyOn(console, method).mockImplementation(() => {});
    }

    // White floor with a dark rectangular wall outline
    const image = new Jimp(WIDTH, HEIGHT, 0xffffffff);
    image.scan(50, 50, 400, 300, (x, y) => {
        if (x < 56 || x > 443 || y < 56 || y > 343) {
            image.setPixelColor(0x000000ff, x, y);
        }
    });

    scanner = new FloorplanScanner();
    imageMatrix = scanner.imageToMatrix(await scanner.preprocessImage(image));
});

afterAll(() => jest.restoreAllMocks());

describe('images of a normal size', () => {
    test('detects walls in a 500x400 image', async () => {
        const result = await scanner.detectWalls(imageMatrix);

        expect(console.error).not.toHaveBeenCalled();
        expect(result.count).toBeGreaterThan(0);
        expect(Math.max(...result.walls.map(wall => wall.confidence))).toBe(1);

        // The outline has both vertical (theta 0) and horizontal (theta 90) walls
        const degrees = result.walls.map(wall => Math.round(wall.theta * 180 / Math.PI));
        expect(degrees).toContain(0);
        expect(degrees).toContain(90);
    });

    test('calculates the bounds of a flat with many points', () => {
        const points = [];
        for (let y = 10; y < 410; y++) {
            for (let x = 20; x < 520; x++) {
                points.push({ x, y });
            }
        }

        expect(scanner.calculateFlatCoordinates([{ points }]))
            .toMatchObject({ minX: 20, maxX: 519, minY: 10, maxY: 409 });
    });
});
