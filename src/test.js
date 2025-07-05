const FloorplanScanner = require('./FloorplanScanner');
const path = require('path');

/**
 * Simple test script to verify floorplan scanner installation
 */
async function testScanner() {
    console.log('🧪 Testing Floorplan Scanner Installation...\n');
    
    try {
        // Initialize scanner
        const scanner = new FloorplanScanner();
        console.log('✅ Scanner initialized successfully');
        
        // Test configuration
        const config = scanner.getConfig();
        console.log('✅ Configuration loaded:', Object.keys(config));
        
        // Test geometric algorithms
        const geometricAlgorithms = require('./math/geometricAlgorithms');
        const geoAlgo = new geometricAlgorithms();
        console.log('✅ Geometric algorithms loaded');
        
        // Test pattern recognition
        const patternRecognition = require('./ml/patternRecognition');
        const patternRec = new patternRecognition();
        console.log('✅ Pattern recognition loaded');
        
        // Test simple matrix operations
        const testMatrix = [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
        ];
        
        const gaussianKernel = geoAlgo.createGaussianKernel(3, 1.0);
        console.log('✅ Gaussian kernel creation working');
        
        // Test area calculation
        const testPolygon = [
            {x: 0, y: 0},
            {x: 10, y: 0},
            {x: 10, y: 10},
            {x: 0, y: 10}
        ];
        
        const area = geoAlgo.calculatePolygonArea(testPolygon);
        console.log('✅ Area calculation working:', area);
        
        // Test centroid calculation
        const centroid = patternRec.computeCentroid(testPolygon);
        console.log('✅ Centroid calculation working:', centroid);
        
        console.log('\n🎉 All tests passed! Floorplan scanner is ready to use.');
        console.log('\n📋 Next steps:');
        console.log('1. Start the server: npm start');
        console.log('2. Test with a floorplan image: curl -X POST -F "floorplan=@your-image.jpg" http://localhost:3000/api/analyze');
        console.log('3. Check API documentation: http://localhost:3000/api/config');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('\n🔧 Troubleshooting:');
        console.error('1. Make sure all dependencies are installed: npm install');
        console.error('2. Check Node.js version (>= 16.0.0): node --version');
        console.error('3. Verify file permissions and paths');
        process.exit(1);
    }
}

// Run test if this file is executed directly
if (require.main === module) {
    testScanner();
}

module.exports = { testScanner }; 