# # imageScanLite Advanced Floorplan Scanner

A cutting-edge JavaScript-based floorplan analysis system that combines advanced mathematical theories with computer vision algorithms to accurately detect corners, walls, rooms, and flats from floorplan images.

## 🌟 Features

### 🔍 **Advanced Detection Capabilities**
- **Corner Detection**: Harris corner detector with adaptive thresholding
- **Wall Detection**: Hough transform with probabilistic line detection
- **Room Segmentation**: Connected components analysis with Union-Find algorithm
- **Flat/Apartment Detection**: Hierarchical clustering with silhouette analysis
- **Area Calculation**: Polygon triangulation using ear clipping algorithm

### 🧮 **Mathematical Theories Implemented**
- **Harris Corner Detector**: Based on "A Combined Corner and Edge Detector" by Harris & Stephens
- **Hough Transform**: Probabilistic line detection with angle quantization
- **Canny Edge Detection**: Multi-stage edge detection with hysteresis
- **DBSCAN Clustering**: Density-based spatial clustering for room segmentation
- **Hierarchical Clustering**: Ward linkage for flat detection
- **Polygon Triangulation**: Ear clipping algorithm for area calculation
- **Union-Find**: Path compression for connected components

### 📊 **Comprehensive Analysis**
- Real-time corner coordinates and confidence scores
- Wall detection with angle and length analysis
- Room boundaries and area calculations
- Flat/apartment identification with individual coordinates
- Total floor area and statistical analysis
- Quality metrics and validation results

### 🌐 **Web Interface**
- **Modern Frontend**: Clean, responsive web interface for easy uploads
- **Real-time Analysis**: Instant JSON results display
- **File Validation**: Automatic image format and size validation
- **Error Handling**: User-friendly error messages

## 🚀 Quick Start

### Prerequisites
- Node.js >= 16.0.0
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd floorplan-scanner
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the server**
```bash
npm start
```

4. **Open the web interface**
Visit `http://localhost:3000/` in your browser

## 🌐 Web Interface Usage

### Upload and Analyze
1. **Open**: `http://localhost:3000/`
2. **Select**: Choose a floorplan image (PNG, JPEG, BMP, TIFF)
3. **Upload**: Click "Analyze Floorplan"
4. **View Results**: See the JSON analysis results instantly

### Supported Image Formats
- PNG, JPEG, JPG, BMP, TIFF
- Maximum file size: 10MB
- Recommended: High contrast, clear floorplan images

## 📖 API Documentation

### Web Interface
```bash
GET /
```
Returns the frontend uploader interface.

### API Documentation
```bash
GET /api
```
Returns comprehensive API documentation and usage examples.

### Health Check
```bash
GET /health
```
Returns server status and version information.

### Configuration
```bash
GET /api/config
```
Get current scanner configuration.

```bash
POST /api/config
Content-Type: application/json

{
  "cornerDetection": {
    "windowSize": 3,
    "k": 0.04,
    "threshold": 0.01
  },
  "wallDetection": {
    "minLength": 20,
    "angleTolerance": 0.1
  }
}
```
Update scanner configuration.

### Full Analysis
```bash
POST /api/analyze
Content-Type: multipart/form-data

# Upload floorplan image
curl -X POST -F "floorplan=@your-floorplan.jpg" http://localhost:3000/api/analyze
```

### Base64 Analysis
```bash
POST /api/analyze/base64
Content-Type: application/json

{
  "imageData": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
  "filename": "floorplan.jpg"
}
```

### Individual Component Analysis
```bash
# Corner detection only
POST /api/analyze/corners

# Wall detection only
POST /api/analyze/walls

# Room detection only
POST /api/analyze/rooms

# Flat detection only
POST /api/analyze/flats
```

## 📊 Response Format

### Full Analysis Response
```json
{
  "success": true,
  "results": {
    "corners": {
      "corners": [
        {
          "x": 150,
          "y": 200,
          "response": 0.85
        }
      ],
      "count": 12,
      "confidence": 0.78
    },
    "walls": {
      "walls": [
        {
          "rho": 100,
          "theta": 1.57,
          "votes": 45,
          "confidence": 0.92,
          "endpoints": [
            {"x": 0, "y": 100},
            {"x": 300, "y": 100}
          ]
        }
      ],
      "count": 8,
      "confidence": 0.85
    },
    "rooms": {
      "rooms": [
        {
          "id": 0,
          "centroid": {"x": 150, "y": 150},
          "area": 2500,
          "perimeter": 200,
          "confidence": 0.88
        }
      ],
      "count": 4,
      "confidence": 0.82
    },
    "flats": {
      "flats": [
        {
          "id": 0,
          "totalArea": 5000,
          "roomCount": 3,
          "confidence": 0.90,
          "coordinates": {
            "minX": 0,
            "maxX": 300,
            "minY": 0,
            "maxY": 200,
            "center": {"x": 150, "y": 100}
          }
        }
      ],
      "count": 2,
      "confidence": 0.87
    },
    "areas": {
      "totalFloorArea": 10000,
      "averageRoomArea": 2500,
      "averageFlatArea": 5000
    },
    "qualityMetrics": {
      "overallQuality": 0.83
    },
    "statistics": {
      "totalCorners": 12,
      "totalWalls": 8,
      "totalRooms": 4,
      "totalFlats": 2
    }
  }
}
```

## 🧮 Mathematical Algorithms

### Harris Corner Detector
The Harris corner detector identifies corners by analyzing the local autocorrelation matrix of image gradients:

```javascript
// Structure tensor components
Ixx = gradX², Iyy = gradY², Ixy = gradX × gradY

// Corner response
R = det(M) - k × trace(M)²
where M = [Ixx Ixy; Ixy Iyy]
```

### Hough Transform
The Hough transform detects lines by voting in parameter space:

```javascript
// Line equation: ρ = x cos(θ) + y sin(θ)
// For each edge point (x,y), vote for all possible (ρ,θ) combinations
```

### DBSCAN Clustering
Density-based clustering for room segmentation:

```javascript
// For each point p:
// 1. Find neighbors within ε distance
// 2. If neighbors ≥ minPts, start new cluster
// 3. Expand cluster recursively
```

### Hierarchical Clustering
Ward linkage for flat detection:

```javascript
// Ward's method minimizes within-cluster variance
// Optimal clusters determined by silhouette analysis
```

## ⚙️ Configuration

### Corner Detection
```javascript
cornerDetection: {
  windowSize: 3,        // Gaussian window size
  k: 0.04,             // Harris parameter
  threshold: 0.01      // Response threshold
}
```

### Wall Detection
```javascript
wallDetection: {
  minLength: 20,        // Minimum wall length
  angleTolerance: 0.1,  // Parallel wall tolerance
  rhoResolution: 1,     // Distance resolution
  thetaResolution: π/180 // Angle resolution
}
```

### Room Detection
```javascript
roomDetection: {
  eps: 50,             // DBSCAN epsilon
  minPts: 5            // Minimum points for cluster
}
```

## 🔧 Development

### Project Structure
```
├── public/
│   └── index.html          # Frontend uploader
├── src/
│   ├── math/
│   │   └── geometricAlgorithms.js    # Mathematical algorithms
│   ├── ml/
│   │   └── patternRecognition.js     # Machine learning components
│   ├── FloorplanScanner.js           # Main scanner class
│   ├── index.js                      # Express server
│   └── test.js                       # Installation test
├── examples/
│   └── basic-usage.js                # Usage examples
├── tests/
│   ├── api.test.js                   # API tests (Jest)
│   └── scanner.test.js               # Scanner tests (Jest)
└── uploads/                          # Temporary upload directory
```

### Running Tests
```bash
# Run the automated tests
npm test

# Test installation
node src/test.js

# Test basic functionality
node examples/basic-usage.js
```

### Development Mode
```bash
npm run dev
```

## 📈 Performance Optimization

### Image Preprocessing
- Automatic contrast enhancement
- Gaussian smoothing for noise reduction
- Adaptive thresholding

### Algorithm Optimizations
- Non-maximum suppression for corner detection
- RANSAC for robust line fitting
- Path compression in Union-Find
- Early termination in clustering

### Memory Management
- Automatic cleanup of uploaded files
- Efficient matrix operations
- Streaming processing for large images

## 🛡️ Security Features

- **Helmet.js**: Security headers (CSP disabled for development)
- **CORS**: Cross-origin resource sharing
- **File validation**: Image type and size checks
- **Input sanitization**: Request validation
- **Error handling**: Graceful error responses

## 📝 Usage Examples

### Web Interface
1. Open `http://localhost:3000/`
2. Upload a floorplan image
3. View JSON results instantly

### JavaScript Client
```javascript
// Upload and analyze floorplan
const formData = new FormData();
formData.append('floorplan', fileInput.files[0]);

const response = await fetch('http://localhost:3000/api/analyze', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(`Detected ${result.results.corners.count} corners`);
console.log(`Found ${result.results.flats.count} flats`);
```

### Python Client
```python
import requests

with open('floorplan.jpg', 'rb') as f:
    files = {'floorplan': f}
    response = requests.post('http://localhost:3000/api/analyze', files=files)
    
result = response.json()
print(f"Total area: {result['results']['areas']['totalFloorArea']}")
```

### cURL Example
```bash
curl -X POST \
  -F "floorplan=@floorplan.jpg" \
  http://localhost:3000/api/analyze
```

## 🎯 Use Cases

- **Real Estate**: Automated floorplan analysis for property listings
- **Architecture**: CAD integration and building information modeling
- **Construction**: Quantity surveying and material estimation
- **Interior Design**: Room layout optimization
- **Property Management**: Space utilization analysis

## 🔍 Troubleshooting

### Common Issues
1. **"Endpoint not found"**: Make sure you're using the correct URL (`/` for frontend, `/api/analyze` for API)
2. **File upload errors**: Check file format (PNG, JPEG, etc.) and size (< 10MB)
3. **Analysis fails**: Ensure image has good contrast between walls and background

### Debug Mode
```bash
# Check server status
curl http://localhost:3000/health

# View API documentation
curl http://localhost:3000/api

# Test with sample image
curl -X POST -F "floorplan=@test-image.jpg" http://localhost:3000/api/analyze
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Harris & Stephens for corner detection algorithm
- David Eberly for polygon triangulation
- OpenCV community for computer vision inspiration
- Academic research in computational geometry

## 📞 Support

For questions and support:
- Create an issue on GitHub
- Check the API documentation at `/api`
- Review the mathematical algorithms in the source code
- Use the web interface at `/` for easy testing

---

**Built with ❤️ using advanced mathematical theories and modern JavaScript**

**🌐 Web Interface**: `http://localhost:3000/`  
**📚 API Docs**: `http://localhost:3000/api`  
**🏥 Health Check**: `http://localhost:3000/health` 