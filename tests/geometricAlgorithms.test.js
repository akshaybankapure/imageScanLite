const GeometricAlgorithms = require('../src/math/geometricAlgorithms');

const algorithms = new GeometricAlgorithms();

const createImage = (width, height, valueAt) =>
    Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_, x) => valueAt(x, y)));

describe('houghLineDetection', () => {
    // Vote on known edge pixels so only the Hough step is under test
    const strongestLine = (isEdge, rhoResolution) => {
        const spy = jest.spyOn(algorithms, 'cannyEdgeDetection').mockImplementation(image => image);
        try {
            return algorithms.houghLineDetection(createImage(120, 90, isEdge), rhoResolution)[0];
        } finally {
            spy.mockRestore();
        }
    };

    test.each([1, 2, 0.5])('reports the position of straight lines at rho resolution %p', resolution => {
        const vertical = strongestLine(x => (x === 80 ? 1 : 0), resolution);
        expect(vertical).toMatchObject({ rho: 80, theta: 0, votes: 90 });

        const horizontal = strongestLine((x, y) => (y === 30 ? 1 : 0), resolution);
        expect(horizontal.rho).toBe(30);
        expect(horizontal.theta).toBeCloseTo(Math.PI / 2);
        expect(horizontal.votes).toBe(120);
    });

    test('reports a negative rho for a line that crosses the x axis first', () => {
        // The normal of y = x - 40 at 135 degrees points away from the line
        const line = strongestLine((x, y) => (y === x - 40 ? 1 : 0), 1);

        expect(line.votes).toBe(80);
        const distances = [[40, 0], [80, 40], [119, 79]].map(([x, y]) =>
            Math.abs(x * Math.cos(line.theta) + y * Math.sin(line.theta) - line.rho));
        expect(Math.max(...distances)).toBeLessThanOrEqual(1);
        expect(line.rho).toBe(-28);
    });
});

describe('nonMaximumSuppression', () => {
    // A ridge one pixel wide at its peak, with weaker pixels on both sides
    test.each([
        [0, 1, 0], [45, 1, 1], [90, 0, 1], [135, -1, 1],
        [180, -1, 0], [-45, 1, -1], [-90, 0, -1], [-135, -1, -1]
    ])('thins an edge with a gradient at %p degrees', (degrees, dx, dy) => {
        const offset = (x, y) => (x - 5) * dx + (y - 5) * dy;
        const magnitude = createImage(11, 11, (x, y) => 10 - Math.min(9, Math.abs(offset(x, y))));
        const direction = createImage(11, 11, () => degrees * Math.PI / 180);

        const result = algorithms.nonMaximumSuppression(magnitude, direction);

        for (let y = 1; y < 10; y++) {
            for (let x = 1; x < 10; x++) {
                const distance = Math.abs(offset(x, y));
                if (distance === 0) {
                    expect(result[y][x]).toBe(10);
                } else if (distance >= 2 && distance < 7) {
                    // Pixels right beside a diagonal ridge tie with each other, and
                    // the magnitude is flat further out, so neither is checked
                    expect(result[y][x]).toBe(0);
                }
            }
        }
    });
});
