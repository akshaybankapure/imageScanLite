const GeometricAlgorithms = require('./math/geometricAlgorithms');
const PatternRecognition = require('./ml/patternRecognition');
const Jimp = require('jimp');

/**
 * Advanced Floorplan Scanner
 * Integrates latest mathematical theories and computer vision algorithms
 * for accurate floorplan analysis
 */
class FloorplanScanner {
    constructor() {
        this.geometricAlgorithms = new GeometricAlgorithms();
        this.patternRecognition = new PatternRecognition();
        this.config = {
            cornerDetection: {
                windowSize: 3,
                k: 0.04,
                threshold: 0.01
            },
            wallDetection: {
                minLength: 20,
                angleTolerance: 0.1,
                rhoResolution: 1,
                thetaResolution: Math.PI / 180
            },
            roomDetection: {
                eps: 50,
                minPts: 5
            },
            flatDetection: {
                linkage: 'ward'
            }
        };
    }

    /**
     * Main analysis function - processes floorplan image and returns comprehensive results
     */
    async analyzeFloorplan(imagePath) {
        try {
            console.log('Starting floorplan analysis...');
            
            // Load and preprocess image
            const image = await this.loadImage(imagePath);
            const processedImage = await this.preprocessImage(image);
            
            // Convert to grayscale matrix
            const imageMatrix = this.imageToMatrix(processedImage);
            
            // Perform comprehensive analysis
            const results = {
                corners: await this.detectCorners(imageMatrix),
                walls: await this.detectWalls(imageMatrix),
                rooms: await this.detectRooms(imageMatrix),
                flats: await this.detectFlats(imageMatrix),
                areas: await this.calculateAreas(imageMatrix),
                metadata: {
                    imageSize: { width: image.getWidth(), height: image.getHeight() },
                    processingTime: Date.now(),
                    algorithmVersion: '1.0.0'
                }
            };
            
            // Post-process and enhance results
            const enhancedResults = await this.enhanceResults(results, imageMatrix);
            
            console.log('Floorplan analysis completed successfully');
            return enhancedResults;
            
        } catch (error) {
            console.error('Error in floorplan analysis:', error);
            throw new Error(`Floorplan analysis failed: ${error.message}`);
        }
    }

    /**
     * Load and validate image from a file path or an image Buffer
     */
    async loadImage(imagePath) {
        try {
            const image = await Jimp.read(imagePath);
            
            // Validate image dimensions
            if (image.getWidth() < 100 || image.getHeight() < 100) {
                throw new Error('Image too small for analysis');
            }
            
            if (image.getWidth() > 5000 || image.getHeight() > 5000) {
                console.warn('Large image detected, consider resizing for better performance');
            }
            
            return image;
        } catch (error) {
            throw new Error(`Failed to load image: ${error.message}`);
        }
    }

    /**
     * Preprocess image for optimal analysis
     */
    async preprocessImage(image) {
        try {
            // Convert to grayscale
            let processed = image.grayscale();
            
            // Enhance contrast
            processed = processed.contrast(0.2);
            
            // Apply slight blur to reduce noise
            processed = processed.convolute([
                [1/9, 1/9, 1/9],
                [1/9, 1/9, 1/9],
                [1/9, 1/9, 1/9]
            ]);
            
            // Normalize brightness
            processed = processed.normalize();
            
            return processed;
        } catch (error) {
            throw new Error(`Image preprocessing failed: ${error.message}`);
        }
    }

    /**
     * Convert Jimp image to 2D matrix
     */
    imageToMatrix(image) {
        const width = image.getWidth();
        const height = image.getHeight();
        const matrix = Array(height).fill().map(() => Array(width).fill(0));
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const pixel = Jimp.intToRGBA(image.getPixelColor(x, y));
                matrix[y][x] = pixel.r / 255.0; // Normalize to [0,1]
            }
        }
        
        return matrix;
    }

    /**
     * Detect corners using Harris corner detector
     */
    async detectCorners(imageMatrix) {
        console.log('Detecting corners...');
        
        try {
            const corners = this.geometricAlgorithms.harrisCornerDetector(
                imageMatrix,
                this.config.cornerDetection.windowSize,
                this.config.cornerDetection.k,
                this.config.cornerDetection.threshold
            );
            
            // Filter and validate corners
            const validCorners = corners.filter(corner => 
                corner.response > this.config.cornerDetection.threshold
            );
            
            console.log(`Detected ${validCorners.length} corners`);
            return {
                corners: validCorners,
                count: validCorners.length,
                confidence: this.calculateAverageConfidence(validCorners, 'response')
            };
            
        } catch (error) {
            console.error('Corner detection failed:', error);
            return { corners: [], count: 0, confidence: 0 };
        }
    }

    /**
     * Detect walls using Hough transform and line fitting
     */
    async detectWalls(imageMatrix) {
        console.log('Detecting walls...');
        
        try {
            // First detect edges
            const edges = this.geometricAlgorithms.cannyEdgeDetection(imageMatrix);
            
            // Then detect lines using Hough transform
            const lines = this.geometricAlgorithms.houghLineDetection(
                imageMatrix,
                this.config.wallDetection.rhoResolution,
                this.config.wallDetection.thetaResolution
            );
            
            // Convert lines to wall objects
            const maxVotes = lines.reduce((max, line) => Math.max(max, line.votes), 0);
            const walls = lines.map(line => ({
                rho: line.rho,
                theta: line.theta,
                votes: line.votes,
                confidence: line.votes / maxVotes,
                endpoints: this.calculateLineEndpoints(line, imageMatrix[0].length, imageMatrix.length)
            }));
            
            // Filter walls by confidence
            const validWalls = walls.filter(wall => 
                wall.confidence > 0.3 && wall.votes > 10
            );
            
            console.log(`Detected ${validWalls.length} walls`);
            return {
                walls: validWalls,
                count: validWalls.length,
                confidence: this.calculateAverageConfidence(validWalls, 'confidence')
            };
            
        } catch (error) {
            console.error('Wall detection failed:', error);
            return { walls: [], count: 0, confidence: 0 };
        }
    }

    /**
     * Detect rooms using connected components analysis
     */
    async detectRooms(imageMatrix) {
        console.log('Detecting rooms...');
        
        try {
            // Create binary image for room detection
            const binaryImage = this.createBinaryImage(imageMatrix, 0.5);
            
            // Find connected components
            const components = this.geometricAlgorithms.findConnectedComponents(binaryImage);
            
            // Filter components by size
            const validComponents = components.filter(component => 
                component.length > 100 // Minimum room size
            );
            
            // Convert components to room objects
            const rooms = validComponents.map((component, index) => {
                const centroid = this.calculateCentroid(component);
                const area = this.calculatePolygonArea(component);
                const boundary = this.extractBoundary(component);
                
                return {
                    id: index,
                    points: component,
                    centroid: centroid,
                    area: area,
                    boundary: boundary,
                    perimeter: this.calculatePerimeter(boundary),
                    confidence: this.calculateRoomConfidence(component, area)
                };
            });
            
            console.log(`Detected ${rooms.length} rooms`);
            return {
                rooms: rooms,
                count: rooms.length,
                confidence: this.calculateAverageConfidence(rooms, 'confidence')
            };
            
        } catch (error) {
            console.error('Room detection failed:', error);
            return { rooms: [], count: 0, confidence: 0 };
        }
    }

    /**
     * Detect flats/apartments using clustering
     */
    async detectFlats(imageMatrix) {
        console.log('Detecting flats...');
        
        try {
            // First detect rooms
            const roomResults = await this.detectRooms(imageMatrix);
            const rooms = roomResults.rooms;
            
            if (rooms.length === 0) {
                return { flats: [], count: 0, confidence: 0 };
            }
            
            // Use pattern recognition to detect flats
            const flats = this.patternRecognition.detectFlats(
                rooms,
                this.config.flatDetection.linkage
            );
            
            // Convert to flat objects
            const flatObjects = flats.map((flat, index) => {
                const allPoints = flat.flatMap(room => room.points);
                const centroid = this.calculateCentroid(allPoints);
                const area = flat.reduce((sum, room) => sum + room.area, 0);
                const roomCount = flat.length;
                
                return {
                    id: index,
                    rooms: flat,
                    centroid: centroid,
                    totalArea: area,
                    roomCount: roomCount,
                    confidence: this.calculateFlatConfidence(flat),
                    coordinates: this.calculateFlatCoordinates(flat)
                };
            });
            
            console.log(`Detected ${flatObjects.length} flats`);
            return {
                flats: flatObjects,
                count: flatObjects.length,
                confidence: this.calculateAverageConfidence(flatObjects, 'confidence')
            };
            
        } catch (error) {
            console.error('Flat detection failed:', error);
            return { flats: [], count: 0, confidence: 0 };
        }
    }

    /**
     * Calculate areas for all detected regions
     */
    async calculateAreas(imageMatrix) {
        console.log('Calculating areas...');
        
        try {
            const roomResults = await this.detectRooms(imageMatrix);
            const flatResults = await this.detectFlats(imageMatrix);
            
            const areas = {
                totalFloorArea: 0,
                roomAreas: [],
                flatAreas: [],
                averageRoomArea: 0,
                averageFlatArea: 0
            };
            
            // Calculate room areas
            if (roomResults.rooms.length > 0) {
                areas.roomAreas = roomResults.rooms.map(room => ({
                    roomId: room.id,
                    area: room.area,
                    confidence: room.confidence
                }));
                
                areas.averageRoomArea = areas.roomAreas.reduce((sum, r) => sum + r.area, 0) / areas.roomAreas.length;
            }
            
            // Calculate flat areas
            if (flatResults.flats.length > 0) {
                areas.flatAreas = flatResults.flats.map(flat => ({
                    flatId: flat.id,
                    area: flat.totalArea,
                    roomCount: flat.roomCount,
                    confidence: flat.confidence
                }));
                
                areas.averageFlatArea = areas.flatAreas.reduce((sum, f) => sum + f.area, 0) / areas.flatAreas.length;
            }
            
            // Calculate total floor area
            areas.totalFloorArea = areas.flatAreas.reduce((sum, flat) => sum + flat.area, 0);
            
            console.log(`Total floor area: ${areas.totalFloorArea.toFixed(2)} square units`);
            return areas;
            
        } catch (error) {
            console.error('Area calculation failed:', error);
            return {
                totalFloorArea: 0,
                roomAreas: [],
                flatAreas: [],
                averageRoomArea: 0,
                averageFlatArea: 0
            };
        }
    }

    /**
     * Enhance results with additional analysis
     */
    async enhanceResults(results, imageMatrix) {
        console.log('Enhancing results...');
        
        try {
            const enhanced = { ...results };
            
            // Add geometric relationships
            enhanced.geometricRelations = this.analyzeGeometricRelations(results);
            
            // Add quality metrics
            enhanced.qualityMetrics = this.calculateQualityMetrics(results);
            
            // Add statistical analysis
            enhanced.statistics = this.calculateStatistics(results);
            
            // Add validation results
            enhanced.validation = this.validateResults(results);
            
            return enhanced;
            
        } catch (error) {
            console.error('Result enhancement failed:', error);
            return results;
        }
    }

    // Helper methods
    calculateLineEndpoints(line, width, height) {
        const { rho, theta } = line;
        
        // Calculate intersection with image boundaries
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);
        
        const points = [];
        
        // Check intersection with each boundary
        const boundaries = [
            { x: 0, y: 0, dx: 1, dy: 0 }, // Top
            { x: 0, y: height - 1, dx: 1, dy: 0 }, // Bottom
            { x: 0, y: 0, dx: 0, dy: 1 }, // Left
            { x: width - 1, y: 0, dx: 0, dy: 1 } // Right
        ];
        
        for (const boundary of boundaries) {
            const t = (rho - boundary.x * cosTheta - boundary.y * sinTheta) / 
                     (boundary.dx * cosTheta + boundary.dy * sinTheta);
            
            if (t >= 0 && t <= (boundary.dx === 1 ? width : height)) {
                const x = boundary.x + boundary.dx * t;
                const y = boundary.y + boundary.dy * t;
                
                if (x >= 0 && x < width && y >= 0 && y < height) {
                    points.push({ x, y });
                }
            }
        }
        
        return points.slice(0, 2); // Return only first two points
    }

    createBinaryImage(imageMatrix, threshold) {
        return imageMatrix.map(row => 
            row.map(pixel => pixel > threshold ? 1 : 0)
        );
    }

    calculateCentroid(points) {
        const sumX = points.reduce((sum, p) => sum + p.x, 0);
        const sumY = points.reduce((sum, p) => sum + p.y, 0);
        return {
            x: sumX / points.length,
            y: sumY / points.length
        };
    }

    calculatePolygonArea(vertices) {
        return this.geometricAlgorithms.calculatePolygonArea(vertices);
    }

    extractBoundary(points) {
        // Simple boundary extraction - could be enhanced with convex hull
        return points.filter((point, index) => {
            const next = points[(index + 1) % points.length];
            const distance = Math.sqrt((point.x - next.x) ** 2 + (point.y - next.y) ** 2);
            return distance > 1; // Filter out very close points
        });
    }

    calculatePerimeter(boundary) {
        let perimeter = 0;
        for (let i = 0; i < boundary.length; i++) {
            const j = (i + 1) % boundary.length;
            const dx = boundary[j].x - boundary[i].x;
            const dy = boundary[j].y - boundary[i].y;
            perimeter += Math.sqrt(dx * dx + dy * dy);
        }
        return perimeter;
    }

    calculateRoomConfidence(points, area) {
        // Higher confidence for larger, more regular rooms
        const perimeter = this.calculatePerimeter(this.extractBoundary(points));
        const compactness = (4 * Math.PI * area) / (perimeter * perimeter);
        return Math.min(1.0, compactness * 10); // Scale to [0,1]
    }

    calculateFlatConfidence(rooms) {
        // Higher confidence for flats with more rooms and larger total area
        const totalArea = rooms.reduce((sum, room) => sum + room.area, 0);
        const roomCount = rooms.length;
        return Math.min(1.0, (totalArea / 1000) * (roomCount / 5));
    }

    calculateFlatCoordinates(rooms) {
        // Calculate bounding box for flat
        const allPoints = rooms.flatMap(room => room.points);
        
        // A flat can hold every pixel of its rooms, too many to spread into Math.min
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const { x, y } of allPoints) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        
        return {
            minX,
            maxX,
            minY,
            maxY,
            center: this.calculateCentroid(allPoints)
        };
    }

    calculateAverageConfidence(items, confidenceField) {
        if (items.length === 0) return 0;
        return items.reduce((sum, item) => sum + item[confidenceField], 0) / items.length;
    }

    analyzeGeometricRelations(results) {
        const relations = {
            wallCornerConnections: [],
            roomWallAdjacency: [],
            flatRoomContainment: []
        };
        
        // Analyze wall-corner connections
        if (results.walls && results.corners) {
            for (const corner of results.corners.corners) {
                const connectedWalls = results.walls.walls.filter(wall => {
                    const distance = this.pointToLineDistance(corner, wall);
                    return distance < 10; // Within 10 pixels
                });
                relations.wallCornerConnections.push({
                    corner: corner,
                    walls: connectedWalls
                });
            }
        }
        
        return relations;
    }

    pointToLineDistance(point, wall) {
        const { rho, theta } = wall;
        return Math.abs(point.x * Math.cos(theta) + point.y * Math.sin(theta) - rho);
    }

    calculateQualityMetrics(results) {
        return {
            cornerDetectionQuality: results.corners.confidence,
            wallDetectionQuality: results.walls.confidence,
            roomDetectionQuality: results.rooms.confidence,
            flatDetectionQuality: results.flats.confidence,
            overallQuality: (
                results.corners.confidence + 
                results.walls.confidence + 
                results.rooms.confidence + 
                results.flats.confidence
            ) / 4
        };
    }

    calculateStatistics(results) {
        const stats = {
            totalCorners: results.corners.count,
            totalWalls: results.walls.count,
            totalRooms: results.rooms.count,
            totalFlats: results.flats.count,
            averageRoomsPerFlat: results.flats.count > 0 ? results.rooms.count / results.flats.count : 0,
            wallDensity: results.walls.count / (results.areas.totalFloorArea || 1),
            cornerDensity: results.corners.count / (results.areas.totalFloorArea || 1)
        };
        
        return stats;
    }

    validateResults(results) {
        const validation = {
            isValid: true,
            warnings: [],
            errors: []
        };
        
        // Check for reasonable values
        if (results.corners.count < 4) {
            validation.warnings.push('Very few corners detected - image quality may be poor');
        }
        
        if (results.walls.count < 4) {
            validation.warnings.push('Very few walls detected - may indicate poor image quality');
        }
        
        if (results.rooms.count === 0) {
            validation.errors.push('No rooms detected');
            validation.isValid = false;
        }
        
        if (results.flats.count === 0) {
            validation.warnings.push('No flats detected - may be a single unit floorplan');
        }
        
        // Check for consistency
        if (results.rooms.count < results.flats.count) {
            validation.errors.push('More flats than rooms detected - inconsistent results');
            validation.isValid = false;
        }
        
        return validation;
    }

    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }

    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
}

module.exports = FloorplanScanner; 