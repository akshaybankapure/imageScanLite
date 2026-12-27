const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs').promises;
const FloorplanScanner = require('./FloorplanScanner');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false // Disable CSP for development
}));
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../uploads');
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|bmp|tiff/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'));
        }
    }
});

// Initialize floorplan scanner
const scanner = new FloorplanScanner();

/**
 * Delete an uploaded file. A failed delete is logged and never fails the request.
 */
async function removeUpload(file) {
    try {
        await fs.unlink(file.path);
    } catch (cleanupError) {
        console.warn('Failed to cleanup uploaded file:', cleanupError.message);
    }
}

// API Routes

/**
 * Root endpoint - serve the frontend
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

/**
 * API documentation endpoint
 */
app.get('/api', (req, res) => {
    res.json({
        name: 'Floorplan Scanner API',
        version: '1.0.0',
        description: 'Advanced floorplan analysis using mathematical algorithms',
        endpoints: {
            'GET /health': 'Health check',
            'GET /api/config': 'Get scanner configuration',
            'POST /api/config': 'Update scanner configuration',
            'POST /api/analyze': 'Analyze floorplan (upload image)',
            'POST /api/analyze/base64': 'Analyze floorplan (base64 data)',
            'POST /api/analyze/corners': 'Detect corners only',
            'POST /api/analyze/walls': 'Detect walls only',
            'POST /api/analyze/rooms': 'Detect rooms only',
            'POST /api/analyze/flats': 'Detect flats only'
        },
        usage: {
            frontend: 'Visit / to use the web interface',
            curl: 'curl -X POST -F "floorplan=@image.jpg" http://localhost:3000/api/analyze'
        }
    });
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        service: 'Floorplan Scanner API'
    });
});

/**
 * Get scanner configuration
 */
app.get('/api/config', (req, res) => {
    try {
        const config = scanner.getConfig();
        res.json({
            success: true,
            config: config
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Update scanner configuration
 */
app.post('/api/config', (req, res) => {
    try {
        const newConfig = req.body;
        scanner.updateConfig(newConfig);
        res.json({
            success: true,
            message: 'Configuration updated successfully',
            config: scanner.getConfig()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Analyze floorplan from uploaded image
 */
app.post('/api/analyze', upload.single('floorplan'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No image file provided'
            });
        }

        console.log(`Processing floorplan: ${req.file.originalname}`);
        
        // Analyze the floorplan, removing the upload whether or not it succeeds
        let results;
        try {
            results = await scanner.analyzeFloorplan(req.file.path);
        } finally {
            await removeUpload(req.file);
        }
        
        res.json({
            success: true,
            results: results,
            processingTime: Date.now(),
            originalFilename: req.file.originalname
        });
        
    } catch (error) {
        console.error('Analysis error:', error);
        
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Analyze floorplan from base64 encoded image
 */
app.post('/api/analyze/base64', async (req, res) => {
    try {
        const { imageData, filename = 'floorplan.png' } = req.body;
        
        if (!imageData) {
            return res.status(400).json({
                success: false,
                error: 'No image data provided'
            });
        }

        if (typeof imageData !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'imageData must be a base64 encoded string'
            });
        }

        // Decode in memory, removing the data URL prefix if present. The client
        // supplied filename is only echoed back and never used as a path.
        const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, '');
        const imageBuffer = Buffer.from(base64Data, 'base64');
        
        console.log('Processing base64 floorplan');
        
        // Analyze the floorplan
        const results = await scanner.analyzeFloorplan(imageBuffer);
        
        res.json({
            success: true,
            results: results,
            processingTime: Date.now(),
            originalFilename: filename
        });
        
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Build a handler that runs a single detector on an uploaded image and returns
 * its result under the given response key.
 */
function analyzeComponent(key, label, detect) {
    return async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    error: 'No image file provided'
                });
            }

            let result;
            try {
                const image = await scanner.loadImage(req.file.path);
                const processedImage = await scanner.preprocessImage(image);
                result = await detect(scanner.imageToMatrix(processedImage));
            } finally {
                await removeUpload(req.file);
            }

            res.json({
                success: true,
                [key]: result
            });

        } catch (error) {
            console.error(`${label} detection error:`, error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };
}

/**
 * Get detailed analysis of specific components
 */
app.post('/api/analyze/corners', upload.single('floorplan'),
    analyzeComponent('corners', 'Corner', matrix => scanner.detectCorners(matrix)));

app.post('/api/analyze/walls', upload.single('floorplan'),
    analyzeComponent('walls', 'Wall', matrix => scanner.detectWalls(matrix)));

app.post('/api/analyze/rooms', upload.single('floorplan'),
    analyzeComponent('rooms', 'Room', matrix => scanner.detectRooms(matrix)));

app.post('/api/analyze/flats', upload.single('floorplan'),
    analyzeComponent('flats', 'Flat', matrix => scanner.detectFlats(matrix)));

/**
 * Error handling middleware
 */
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
    });
});

/**
 * 404 handler - only for API endpoints
 */
app.use('/api/*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'API endpoint not found',
        availableEndpoints: [
            'GET /health',
            'GET /api',
            'GET /api/config',
            'POST /api/config',
            'POST /api/analyze',
            'POST /api/analyze/base64',
            'POST /api/analyze/corners',
            'POST /api/analyze/walls',
            'POST /api/analyze/rooms',
            'POST /api/analyze/flats'
        ]
    });
});

// Start the server only when run directly, so tests can import the app
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 Floorplan Scanner API running on port ${PORT}`);
        console.log(`🌐 Frontend: http://localhost:${PORT}/`);
        console.log(`📊 Health check: http://localhost:${PORT}/health`);
        console.log(`🔧 API Documentation: http://localhost:${PORT}/api`);
        console.log(`📁 Upload directory: ${path.join(__dirname, '../uploads')}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
        console.log('SIGTERM received, shutting down gracefully');
        process.exit(0);
    });

    process.on('SIGINT', () => {
        console.log('SIGINT received, shutting down gracefully');
        process.exit(0);
    });
}

module.exports = app;
