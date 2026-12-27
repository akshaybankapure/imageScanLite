const math = require('mathjs');
const { Matrix } = require('ml-matrix');

/**
 * Advanced Geometric Algorithms for Floorplan Analysis
 * Implements latest mathematical theories from computational geometry
 */

class GeometricAlgorithms {
    constructor() {
        this.epsilon = 1e-10; // Numerical precision
    }

    /**
     * Harris Corner Detector with adaptive thresholding
     * Based on: "A Combined Corner and Edge Detector" by Harris & Stephens
     */
    harrisCornerDetector(image, windowSize = 3, k = 0.04, threshold = 0.01) {
        const height = image.length;
        const width = image[0].length;
        const corners = [];
        
        // Sobel operators for gradient computation
        const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
        const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
        
        // Compute gradients
        const gradX = this.convolve2D(image, sobelX);
        const gradY = this.convolve2D(image, sobelY);
        
        // Compute structure tensor components
        const Ixx = this.elementWiseMultiply(gradX, gradX);
        const Iyy = this.elementWiseMultiply(gradY, gradY);
        const Ixy = this.elementWiseMultiply(gradX, gradY);
        
        // Gaussian smoothing
        const gaussianKernel = this.createGaussianKernel(windowSize, 1.0);
        const smoothedIxx = this.convolve2D(Ixx, gaussianKernel);
        const smoothedIyy = this.convolve2D(Iyy, gaussianKernel);
        const smoothedIxy = this.convolve2D(Ixy, gaussianKernel);
        
        // Compute corner response
        for (let y = windowSize; y < height - windowSize; y++) {
            for (let x = windowSize; x < width - windowSize; x++) {
                const det = smoothedIxx[y][x] * smoothedIyy[y][x] - smoothedIxy[y][x] * smoothedIxy[y][x];
                const trace = smoothedIxx[y][x] + smoothedIyy[y][x];
                const response = det - k * trace * trace;
                
                if (response > threshold) {
                    corners.push({ x, y, response });
                }
            }
        }
        
        return this.nonMaximaSuppression(corners, windowSize);
    }

    /**
     * Advanced Hough Transform for line detection
     * Implements probabilistic Hough transform with angle quantization
     */
    houghLineDetection(image, rhoResolution = 1, thetaResolution = Math.PI / 180) {
        const height = image.length;
        const width = image[0].length;
        const maxRho = Math.sqrt(height * height + width * width);
        // rho ranges from -maxRho to maxRho, with the middle bin at rho 0
        const rhoOffset = Math.ceil(maxRho / rhoResolution);
        const rhoBins = 2 * rhoOffset + 1;
        const thetaBins = Math.ceil(Math.PI / thetaResolution);
        
        // Initialize accumulator array
        const accumulator = Array(rhoBins).fill().map(() => Array(thetaBins).fill(0));
        
        // Edge detection using Canny-like approach
        const edges = this.cannyEdgeDetection(image);
        
        // Vote in Hough space
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (edges[y][x] > 0) {
                    for (let thetaIdx = 0; thetaIdx < thetaBins; thetaIdx++) {
                        const theta = thetaIdx * thetaResolution;
                        const rho = x * Math.cos(theta) + y * Math.sin(theta);
                        const rhoIdx = Math.round(rho / rhoResolution) + rhoOffset;
                        
                        if (rhoIdx >= 0 && rhoIdx < rhoBins) {
                            accumulator[rhoIdx][thetaIdx]++;
                        }
                    }
                }
            }
        }
        
        return this.extractLines(accumulator, rhoResolution, thetaResolution, rhoOffset);
    }

    /**
     * Canny Edge Detection with adaptive thresholding
     */
    cannyEdgeDetection(image, lowThreshold = 0.1, highThreshold = 0.3) {
        // Gaussian smoothing
        const gaussianKernel = this.createGaussianKernel(5, 1.0);
        const smoothed = this.convolve2D(image, gaussianKernel);
        
        // Gradient computation
        const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
        const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
        const gradX = this.convolve2D(smoothed, sobelX);
        const gradY = this.convolve2D(smoothed, sobelY);
        
        // Gradient magnitude and direction
        const magnitude = this.computeGradientMagnitude(gradX, gradY);
        const direction = this.computeGradientDirection(gradX, gradY);
        
        // Non-maximum suppression
        const suppressed = this.nonMaximumSuppression(magnitude, direction);
        
        // Double thresholding and edge tracking
        return this.doubleThreshold(suppressed, lowThreshold, highThreshold);
    }

    /**
     * Polygon triangulation using ear clipping algorithm
     * Based on: "Triangulation by Ear Clipping" by David Eberly
     */
    triangulatePolygon(vertices) {
        if (vertices.length < 3) return [];
        
        const triangles = [];
        const polygon = [...vertices];
        
        while (polygon.length > 3) {
            let earFound = false;
            
            for (let i = 0; i < polygon.length; i++) {
                const prev = (i - 1 + polygon.length) % polygon.length;
                const next = (i + 1) % polygon.length;
                
                if (this.isEar(polygon, prev, i, next)) {
                    triangles.push([polygon[prev], polygon[i], polygon[next]]);
                    polygon.splice(i, 1);
                    earFound = true;
                    break;
                }
            }
            
            if (!earFound) break; // Prevent infinite loop
        }
        
        if (polygon.length === 3) {
            triangles.push(polygon);
        }
        
        return triangles;
    }

    /**
     * Area calculation using shoelace formula and triangulation
     */
    calculatePolygonArea(vertices) {
        if (vertices.length < 3) return 0;
        
        // Shoelace formula for simple polygons
        let area = 0;
        for (let i = 0; i < vertices.length; i++) {
            const j = (i + 1) % vertices.length;
            area += vertices[i].x * vertices[j].y;
            area -= vertices[j].x * vertices[i].y;
        }
        
        return Math.abs(area) / 2;
    }

    /**
     * Connected Components Analysis for room detection
     * Implements Union-Find with path compression
     */
    findConnectedComponents(binaryImage) {
        const height = binaryImage.length;
        const width = binaryImage[0].length;
        const parent = Array(height * width).fill(-1);
        const rank = Array(height * width).fill(0);
        
        // Union-Find operations
        const find = (x) => {
            if (parent[x] !== x) {
                parent[x] = find(parent[x]); // Path compression
            }
            return parent[x];
        };
        
        const union = (x, y) => {
            const rootX = find(x);
            const rootY = find(y);
            
            if (rootX === rootY) return;
            
            if (rank[rootX] < rank[rootY]) {
                parent[rootX] = rootY;
            } else if (rank[rootX] > rank[rootY]) {
                parent[rootY] = rootX;
            } else {
                parent[rootY] = rootX;
                rank[rootX]++;
            }
        };
        
        // First pass: initialize and union
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                if (binaryImage[y][x] > 0) {
                    parent[idx] = idx;
                    
                    // Check 8-connectivity
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            if (dx === 0 && dy === 0) continue;
                            
                            const ny = y + dy;
                            const nx = x + dx;
                            
                            if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
                                const nidx = ny * width + nx;
                                if (binaryImage[ny][nx] > 0) {
                                    union(idx, nidx);
                                }
                            }
                        }
                    }
                }
            }
        }
        
        // Second pass: collect components
        const components = new Map();
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                if (binaryImage[y][x] > 0) {
                    const root = find(idx);
                    if (!components.has(root)) {
                        components.set(root, []);
                    }
                    components.get(root).push({ x, y });
                }
            }
        }
        
        return Array.from(components.values());
    }

    // Helper methods
    convolve2D(image, kernel) {
        const height = image.length;
        const width = image[0].length;
        const kernelSize = kernel.length;
        const halfSize = Math.floor(kernelSize / 2);
        
        const result = Array(height).fill().map(() => Array(width).fill(0));
        
        for (let y = halfSize; y < height - halfSize; y++) {
            for (let x = halfSize; x < width - halfSize; x++) {
                let sum = 0;
                for (let ky = 0; ky < kernelSize; ky++) {
                    for (let kx = 0; kx < kernelSize; kx++) {
                        sum += image[y - halfSize + ky][x - halfSize + kx] * kernel[ky][kx];
                    }
                }
                result[y][x] = sum;
            }
        }
        
        return result;
    }

    createGaussianKernel(size, sigma) {
        const kernel = Array(size).fill().map(() => Array(size).fill(0));
        const center = Math.floor(size / 2);
        let sum = 0;
        
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const distance = Math.sqrt((x - center) ** 2 + (y - center) ** 2);
                kernel[y][x] = Math.exp(-(distance ** 2) / (2 * sigma ** 2));
                sum += kernel[y][x];
            }
        }
        
        // Normalize
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                kernel[y][x] /= sum;
            }
        }
        
        return kernel;
    }

    elementWiseMultiply(a, b) {
        return a.map((row, i) => row.map((val, j) => val * b[i][j]));
    }

    nonMaximaSuppression(corners, windowSize) {
        corners.sort((a, b) => b.response - a.response);
        const filtered = [];
        
        for (const corner of corners) {
            let isMax = true;
            for (const existing of filtered) {
                const distance = Math.sqrt((corner.x - existing.x) ** 2 + (corner.y - existing.y) ** 2);
                if (distance < windowSize) {
                    isMax = false;
                    break;
                }
            }
            if (isMax) {
                filtered.push(corner);
            }
        }
        
        return filtered;
    }

    computeGradientMagnitude(gradX, gradY) {
        return gradX.map((row, i) => row.map((val, j) => Math.sqrt(val ** 2 + gradY[i][j] ** 2)));
    }

    computeGradientDirection(gradX, gradY) {
        return gradX.map((row, i) => row.map((val, j) => Math.atan2(gradY[i][j], val)));
    }

    nonMaximumSuppression(magnitude, direction) {
        const height = magnitude.length;
        const width = magnitude[0].length;
        const result = Array(height).fill().map(() => Array(width).fill(0));
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const angle = direction[y][x];
                const mag = magnitude[y][x];
                
                // Quantize angle to 0, 45, 90, 135 degrees. atan2 also returns negative
                // angles, and opposite directions share the same pair of neighbors
                const quantizedAngle = (Math.round(angle / (Math.PI / 4)) + 4) % 4;
                
                let neighbor1, neighbor2;
                switch (quantizedAngle) {
                    case 0: // 0 degrees
                        neighbor1 = magnitude[y][x + 1];
                        neighbor2 = magnitude[y][x - 1];
                        break;
                    case 1: // 45 degrees, pointing down and right because y grows downwards
                        neighbor1 = magnitude[y - 1][x - 1];
                        neighbor2 = magnitude[y + 1][x + 1];
                        break;
                    case 2: // 90 degrees
                        neighbor1 = magnitude[y - 1][x];
                        neighbor2 = magnitude[y + 1][x];
                        break;
                    case 3: // 135 degrees
                        neighbor1 = magnitude[y - 1][x + 1];
                        neighbor2 = magnitude[y + 1][x - 1];
                        break;
                }
                
                if (mag >= neighbor1 && mag >= neighbor2) {
                    result[y][x] = mag;
                }
            }
        }
        
        return result;
    }

    // Loops instead of Math.max(...values), which overflows the call stack
    // once a matrix has more than roughly 100,000 values
    maxOfMatrix(matrix) {
        let max = -Infinity;
        for (const row of matrix) {
            for (const value of row) {
                if (value > max) max = value;
            }
        }
        return max;
    }

    doubleThreshold(image, lowThreshold, highThreshold) {
        const height = image.length;
        const width = image[0].length;
        const result = Array(height).fill().map(() => Array(width).fill(0));
        
        // Find max value for thresholding
        const maxVal = this.maxOfMatrix(image);
        const low = lowThreshold * maxVal;
        const high = highThreshold * maxVal;
        
        // Double thresholding
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (image[y][x] >= high) {
                    result[y][x] = 255; // Strong edge
                } else if (image[y][x] >= low) {
                    result[y][x] = 128; // Weak edge
                }
            }
        }
        
        // Edge tracking by hysteresis - with bounds checking
        let changed = true;
        let iterations = 0;
        const maxIterations = 10; // Prevent infinite loops
        
        while (changed && iterations < maxIterations) {
            changed = false;
            iterations++;
            
            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    if (result[y][x] === 128) {
                        let hasStrongNeighbor = false;
                        
                        // Check 8-connectivity with bounds checking
                        for (let dy = -1; dy <= 1; dy++) {
                            for (let dx = -1; dx <= 1; dx++) {
                                if (dx === 0 && dy === 0) continue;
                                
                                const ny = y + dy;
                                const nx = x + dx;
                                
                                if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
                                    if (result[ny][nx] === 255) {
                                        hasStrongNeighbor = true;
                                        break;
                                    }
                                }
                            }
                            if (hasStrongNeighbor) break;
                        }
                        
                        if (hasStrongNeighbor) {
                            result[y][x] = 255;
                            changed = true;
                        } else {
                            result[y][x] = 0;
                        }
                    }
                }
            }
        }
        
        return result;
    }

    extractLines(accumulator, rhoResolution, thetaResolution, rhoOffset) {
        const lines = [];
        const threshold = this.maxOfMatrix(accumulator) * 0.3;
        
        for (let rhoIdx = 0; rhoIdx < accumulator.length; rhoIdx++) {
            for (let thetaIdx = 0; thetaIdx < accumulator[0].length; thetaIdx++) {
                if (accumulator[rhoIdx][thetaIdx] > threshold) {
                    const rho = (rhoIdx - rhoOffset) * rhoResolution;
                    const theta = thetaIdx * thetaResolution;
                    lines.push({ rho, theta, votes: accumulator[rhoIdx][thetaIdx] });
                }
            }
        }
        
        return lines.sort((a, b) => b.votes - a.votes);
    }

    isEar(polygon, prev, current, next) {
        const v1 = polygon[prev];
        const v2 = polygon[current];
        const v3 = polygon[next];
        
        // Check if angle is convex
        const cross = (v2.x - v1.x) * (v3.y - v1.y) - (v2.y - v1.y) * (v3.x - v1.x);
        if (cross <= 0) return false;
        
        // Check if any other vertex is inside the triangle
        for (let i = 0; i < polygon.length; i++) {
            if (i !== prev && i !== current && i !== next) {
                if (this.pointInTriangle(polygon[i], v1, v2, v3)) {
                    return false;
                }
            }
        }
        
        return true;
    }

    pointInTriangle(point, v1, v2, v3) {
        const d1 = this.sign(point, v1, v2);
        const d2 = this.sign(point, v2, v3);
        const d3 = this.sign(point, v3, v1);
        
        const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
        const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
        
        return !(hasNeg && hasPos);
    }

    sign(p1, p2, p3) {
        return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
    }
}

module.exports = GeometricAlgorithms; 