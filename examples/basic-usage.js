const FloorplanScanner = require('../src/FloorplanScanner');
const path = require('path');

/**
 * Basic usage example for the Floorplan Scanner
 * This demonstrates how to use the scanner programmatically
 */
async function basicUsage() {
    console.log('🏠 Floorplan Scanner - Basic Usage Example\n');
    
    try {
        // Initialize the scanner
        const scanner = new FloorplanScanner();
        console.log('✅ Scanner initialized');
        
        // Get current configuration
        const config = scanner.getConfig();
        console.log('📋 Current configuration:', JSON.stringify(config, null, 2));
        
        // Example: Update configuration for better corner detection
        scanner.updateConfig({
            cornerDetection: {
                windowSize: 5,
                k: 0.06,
                threshold: 0.015
            }
        });
        console.log('⚙️ Configuration updated for enhanced corner detection');
        
        // Example: Create a simple test image matrix (simulating a floorplan)
        const testImageMatrix = createTestFloorplan();
        console.log('🖼️ Created test floorplan matrix (100x100)');
        
        // Analyze the test floorplan
        console.log('\n🔍 Starting analysis...');
        
        const corners = await scanner.detectCorners(testImageMatrix);
        console.log(`📍 Detected ${corners.count} corners (confidence: ${corners.confidence.toFixed(2)})`);
        
        const walls = await scanner.detectWalls(testImageMatrix);
        console.log(`🧱 Detected ${walls.count} walls (confidence: ${walls.confidence.toFixed(2)})`);
        
        const rooms = await scanner.detectRooms(testImageMatrix);
        console.log(`🚪 Detected ${rooms.count} rooms (confidence: ${rooms.confidence.toFixed(2)})`);
        
        const flats = await scanner.detectFlats(testImageMatrix);
        console.log(`🏢 Detected ${flats.count} flats (confidence: ${flats.confidence.toFixed(2)})`);
        
        const areas = await scanner.calculateAreas(testImageMatrix);
        console.log(`📐 Total floor area: ${areas.totalFloorArea.toFixed(2)} square units`);
        
        // Display detailed results
        console.log('\n📊 Detailed Results:');
        console.log('==================');
        
        if (corners.corners.length > 0) {
            console.log('\n📍 Corner Coordinates:');
            corners.corners.slice(0, 5).forEach((corner, i) => {
                console.log(`  Corner ${i + 1}: (${corner.x}, ${corner.y}) - Response: ${corner.response.toFixed(3)}`);
            });
        }
        
        if (walls.walls.length > 0) {
            console.log('\n🧱 Wall Information:');
            walls.walls.slice(0, 3).forEach((wall, i) => {
                console.log(`  Wall ${i + 1}: θ=${wall.theta.toFixed(2)}°, ρ=${wall.rho.toFixed(1)}, Votes: ${wall.votes}`);
            });
        }
        
        if (rooms.rooms.length > 0) {
            console.log('\n🚪 Room Details:');
            rooms.rooms.forEach((room, i) => {
                console.log(`  Room ${i + 1}: Area=${room.area.toFixed(1)}, Perimeter=${room.perimeter.toFixed(1)}, Confidence=${room.confidence.toFixed(2)}`);
            });
        }
        
        if (flats.flats.length > 0) {
            console.log('\n🏢 Flat Information:');
            flats.flats.forEach((flat, i) => {
                console.log(`  Flat ${i + 1}: ${flat.roomCount} rooms, Area=${flat.totalArea.toFixed(1)}, Confidence=${flat.confidence.toFixed(2)}`);
                console.log(`    Coordinates: (${flat.coordinates.minX}, ${flat.coordinates.minY}) to (${flat.coordinates.maxX}, ${flat.coordinates.maxY})`);
            });
        }
        
        console.log('\n🎉 Analysis completed successfully!');
        console.log('\n💡 Tips for real usage:');
        console.log('1. Use high-quality floorplan images (PNG, JPEG)');
        console.log('2. Ensure good contrast between walls and background');
        console.log('3. Adjust configuration parameters based on image quality');
        console.log('4. For production use, implement proper error handling');
        
    } catch (error) {
        console.error('❌ Error during analysis:', error.message);
        console.error('\n🔧 Make sure:');
        console.error('1. All dependencies are installed: npm install');
        console.error('2. You have a valid floorplan image');
        console.error('3. The image is in a supported format (PNG, JPEG, etc.)');
    }
}

/**
 * Create a simple test floorplan matrix for demonstration
 * This simulates a basic rectangular floorplan with walls
 */
function createTestFloorplan() {
    const size = 100;
    const matrix = Array(size).fill().map(() => Array(size).fill(0));
    
    // Create walls (horizontal and vertical lines)
    for (let i = 0; i < size; i++) {
        // Horizontal walls at y = 20, 40, 60, 80
        if (i === 20 || i === 40 || i === 60 || i === 80) {
            for (let j = 0; j < size; j++) {
                matrix[i][j] = 1; // Wall pixel
            }
        }
        
        // Vertical walls at x = 20, 40, 60, 80
        if (i === 20 || i === 40 || i === 60 || i === 80) {
            for (let j = 0; j < size; j++) {
                matrix[j][i] = 1; // Wall pixel
            }
        }
    }
    
    // Add some noise and corners
    for (let i = 0; i < size; i += 10) {
        for (let j = 0; j < size; j += 10) {
            if (Math.random() > 0.8) {
                matrix[i][j] = 1; // Random corner-like features
            }
        }
    }
    
    return matrix;
}

// Run the example if this file is executed directly
if (require.main === module) {
    basicUsage();
}

module.exports = { basicUsage, createTestFloorplan }; 