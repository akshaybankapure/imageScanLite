const { Matrix } = require('ml-matrix');
const kmeans = require('ml-kmeans');

// Try different import methods for hclust
let hclust;
try {
    hclust = require('ml-hclust');
} catch (error) {
    console.warn('ml-hclust not available, using fallback clustering');
    // Fallback clustering implementation
    hclust = {
        hclust: (data, options) => {
            // Simple fallback clustering
            return {
                cut: (k) => {
                    // Simple k-means fallback
                    const assignments = [];
                    for (let i = 0; i < data.length; i++) {
                        assignments.push(i % k);
                    }
                    return assignments;
                },
                size: data.length,
                data: data
            };
        }
    };
}

/**
 * Advanced Pattern Recognition for Floorplan Analysis
 * Implements latest machine learning theories for object detection and classification
 */

class PatternRecognition {
    constructor() {
        this.featureExtractors = new Map();
        this.classifiers = new Map();
    }

    /**
     * Feature extraction using Scale-Invariant Feature Transform (SIFT) inspired approach
     * Adapted for floorplan-specific features
     */
    extractFeatures(image, keypoints) {
        const features = [];
        
        for (const keypoint of keypoints) {
            const feature = this.computeLocalFeature(image, keypoint);
            features.push(feature);
        }
        
        return features;
    }

    /**
     * Compute local feature descriptor around a keypoint
     */
    computeLocalFeature(image, keypoint, patchSize = 16) {
        const { x, y } = keypoint;
        const halfSize = Math.floor(patchSize / 2);
        const feature = [];
        
        // Extract gradient information in local patch
        for (let dy = -halfSize; dy < halfSize; dy += 2) {
            for (let dx = -halfSize; dx < halfSize; dx += 2) {
                const nx = Math.max(0, Math.min(image[0].length - 1, x + dx));
                const ny = Math.max(0, Math.min(image.length - 1, y + dy));
                
                // Compute gradient magnitude and orientation
                const gradX = this.computeGradientX(image, nx, ny);
                const gradY = this.computeGradientY(image, nx, ny);
                const magnitude = Math.sqrt(gradX * gradX + gradY * gradY);
                const orientation = Math.atan2(gradY, gradX);
                
                feature.push(magnitude, orientation);
            }
        }
        
        // Normalize feature vector
        const norm = Math.sqrt(feature.reduce((sum, val) => sum + val * val, 0));
        return feature.map(val => val / norm);
    }

    /**
     * Advanced clustering for room segmentation using DBSCAN-inspired approach
     */
    clusterRooms(points, eps = 50, minPts = 5) {
        const clusters = [];
        const visited = new Set();
        
        for (let i = 0; i < points.length; i++) {
            if (visited.has(i)) continue;
            
            visited.add(i);
            const neighbors = this.findNeighbors(points, i, eps);
            
            if (neighbors.length < minPts) {
                continue; // Noise point
            }
            
            // Start new cluster
            const cluster = [points[i]];
            const seedSet = [...neighbors];
            
            for (let j = 0; j < seedSet.length; j++) {
                const q = seedSet[j];
                const qIndex = points.findIndex(p => p.x === q.x && p.y === q.y);
                
                if (!visited.has(qIndex)) {
                    visited.add(qIndex);
                    cluster.push(q);
                    
                    const qNeighbors = this.findNeighbors(points, qIndex, eps);
                    if (qNeighbors.length >= minPts) {
                        seedSet.push(...qNeighbors);
                    }
                }
            }
            
            clusters.push(cluster);
        }
        
        return clusters;
    }

    /**
     * Hierarchical clustering for flat/apartment detection
     */
    detectFlats(rooms, linkage = 'ward') {
        if (rooms.length === 0) return [];
        
        // Convert rooms to feature vectors (centroid + area)
        const features = rooms.map(room => {
            const centroid = this.computeCentroid(room);
            const area = this.computeArea(room);
            return [centroid.x, centroid.y, area];
        });
        
        try {
            // Perform hierarchical clustering
            const tree = hclust.hclust(features, {
                method: linkage,
                distance: 'euclidean'
            });
            
            // Cut tree to get optimal number of clusters
            const optimalClusters = this.findOptimalClusters(tree);
            const flatAssignments = tree.cut(optimalClusters);
            
            // Group rooms by flat assignment
            const flats = Array(optimalClusters).fill().map(() => []);
            for (let i = 0; i < rooms.length; i++) {
                flats[flatAssignments[i]].push(rooms[i]);
            }
            
            return flats.filter(flat => flat.length > 0);
        } catch (error) {
            console.warn('Hierarchical clustering failed, using simple clustering:', error.message);
            // Fallback: simple clustering
            const flats = [];
            const roomsPerFlat = Math.max(1, Math.floor(rooms.length / 2));
            
            for (let i = 0; i < rooms.length; i += roomsPerFlat) {
                flats.push(rooms.slice(i, i + roomsPerFlat));
            }
            
            return flats.filter(flat => flat.length > 0);
        }
    }

    /**
     * Advanced wall detection using morphological operations and line fitting
     */
    detectWalls(edges, minLength = 20, angleTolerance = 0.1) {
        const walls = [];
        const lines = this.extractLineSegments(edges);
        
        for (const line of lines) {
            if (line.length < minLength) continue;
            
            // Fit line using RANSAC
            const fittedLine = this.fitLineRANSAC(line, 100, 2.0);
            if (fittedLine) {
                walls.push({
                    points: line,
                    line: fittedLine,
                    length: line.length,
                    confidence: this.computeLineConfidence(line, fittedLine)
                });
            }
        }
        
        // Merge parallel walls
        return this.mergeParallelWalls(walls, angleTolerance);
    }

    /**
     * Corner detection using advanced geometric analysis
     */
    detectCorners(walls, angleThreshold = Math.PI / 6) {
        const corners = [];
        const wallIntersections = this.findWallIntersections(walls);
        
        for (const intersection of wallIntersections) {
            const angle = this.computeIntersectionAngle(intersection.wall1, intersection.wall2);
            
            if (Math.abs(angle - Math.PI / 2) < angleThreshold) {
                corners.push({
                    point: intersection.point,
                    angle: angle,
                    walls: [intersection.wall1, intersection.wall2],
                    confidence: this.computeCornerConfidence(intersection)
                });
            }
        }
        
        return this.filterCornerDuplicates(corners);
    }

    /**
     * Area calculation using advanced polygon algorithms
     */
    calculateAreas(regions) {
        return regions.map(region => {
            const boundary = this.extractBoundary(region);
            const triangulated = this.triangulateRegion(boundary);
            const area = this.computeTriangulatedArea(triangulated);
            
            return {
                region: region,
                boundary: boundary,
                area: area,
                perimeter: this.computePerimeter(boundary)
            };
        });
    }

    // Helper methods
    computeGradientX(image, x, y) {
        const width = image[0].length;
        const left = x > 0 ? image[y][x - 1] : image[y][x];
        const right = x < width - 1 ? image[y][x + 1] : image[y][x];
        return right - left;
    }

    computeGradientY(image, x, y) {
        const height = image.length;
        const top = y > 0 ? image[y - 1][x] : image[y][x];
        const bottom = y < height - 1 ? image[y + 1][x] : image[y][x];
        return bottom - top;
    }

    findNeighbors(points, index, eps) {
        const neighbors = [];
        const target = points[index];
        
        for (let i = 0; i < points.length; i++) {
            if (i === index) continue;
            
            const distance = Math.sqrt(
                (target.x - points[i].x) ** 2 + (target.y - points[i].y) ** 2
            );
            
            if (distance <= eps) {
                neighbors.push(points[i]);
            }
        }
        
        return neighbors;
    }

    computeCentroid(points) {
        // Handle case where points might be a room object with points property
        const pointArray = points.points || points;
        
        if (!Array.isArray(pointArray) || pointArray.length === 0) {
            return { x: 0, y: 0 };
        }
        
        const sumX = pointArray.reduce((sum, p) => sum + p.x, 0);
        const sumY = pointArray.reduce((sum, p) => sum + p.y, 0);
        return {
            x: sumX / pointArray.length,
            y: sumY / pointArray.length
        };
    }

    computeArea(points) {
        // Handle case where points might be a room object with points property
        const pointArray = points.points || points;
        
        if (!Array.isArray(pointArray) || pointArray.length < 3) return 0;
        
        let area = 0;
        for (let i = 0; i < pointArray.length; i++) {
            const j = (i + 1) % pointArray.length;
            area += pointArray[i].x * pointArray[j].y;
            area -= pointArray[j].x * pointArray[i].y;
        }
        
        return Math.abs(area) / 2;
    }

    findOptimalClusters(tree) {
        // Use silhouette analysis to find optimal number of clusters
        const maxClusters = Math.min(10, tree.size);
        let bestSilhouette = -1;
        let optimalClusters = 2;
        
        for (let k = 2; k <= maxClusters; k++) {
            const assignments = tree.cut(k);
            const silhouette = this.computeSilhouetteScore(tree.data, assignments);
            
            if (silhouette > bestSilhouette) {
                bestSilhouette = silhouette;
                optimalClusters = k;
            }
        }
        
        return optimalClusters;
    }

    computeSilhouetteScore(data, assignments) {
        // Simplified silhouette score computation
        let totalSilhouette = 0;
        const uniqueAssignments = [...new Set(assignments)];
        
        for (let i = 0; i < data.length; i++) {
            const cluster = assignments[i];
            const sameCluster = data.filter((_, j) => assignments[j] === cluster && i !== j);
            const otherClusters = uniqueAssignments.filter(c => c !== cluster);
            
            if (sameCluster.length === 0) {
                totalSilhouette += 0;
                continue;
            }
            
            // Average distance to same cluster
            const a = sameCluster.reduce((sum, point) => {
                return sum + this.euclideanDistance(data[i], point);
            }, 0) / sameCluster.length;
            
            // Minimum average distance to other clusters
            let minB = Infinity;
            for (const otherCluster of otherClusters) {
                const otherPoints = data.filter((_, j) => assignments[j] === otherCluster);
                const b = otherPoints.reduce((sum, point) => {
                    return sum + this.euclideanDistance(data[i], point);
                }, 0) / otherPoints.length;
                minB = Math.min(minB, b);
            }
            
            const silhouette = (minB - a) / Math.max(a, minB);
            totalSilhouette += silhouette;
        }
        
        return totalSilhouette / data.length;
    }

    euclideanDistance(a, b) {
        return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
    }

    extractLineSegments(edges) {
        const lines = [];
        const visited = new Set();
        
        for (let y = 0; y < edges.length; y++) {
            for (let x = 0; x < edges[0].length; x++) {
                if (edges[y][x] > 0 && !visited.has(`${x},${y}`)) {
                    const line = this.traceLine(edges, x, y, visited);
                    if (line.length > 5) {
                        lines.push(line);
                    }
                }
            }
        }
        
        return lines;
    }

    traceLine(edges, startX, startY, visited) {
        const line = [];
        const stack = [{ x: startX, y: startY }];
        
        while (stack.length > 0) {
            const { x, y } = stack.pop();
            const key = `${x},${y}`;
            
            if (visited.has(key) || edges[y][x] === 0) continue;
            
            visited.add(key);
            line.push({ x, y });
            
            // Add neighbors
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) continue;
                    
                    const nx = x + dx;
                    const ny = y + dy;
                    
                    if (nx >= 0 && nx < edges[0].length && ny >= 0 && ny < edges.length) {
                        stack.push({ x: nx, y: ny });
                    }
                }
            }
        }
        
        return line;
    }

    fitLineRANSAC(points, iterations = 100, threshold = 2.0) {
        let bestLine = null;
        let bestInliers = 0;
        
        for (let i = 0; i < iterations; i++) {
            // Randomly sample 2 points
            const idx1 = Math.floor(Math.random() * points.length);
            let idx2 = Math.floor(Math.random() * points.length);
            while (idx2 === idx1) {
                idx2 = Math.floor(Math.random() * points.length);
            }
            
            const p1 = points[idx1];
            const p2 = points[idx2];
            
            // Fit line through these points
            const line = this.fitLineToPoints(p1, p2);
            
            // Count inliers
            let inliers = 0;
            for (const point of points) {
                const distance = this.pointToLineDistance(point, line);
                if (distance < threshold) {
                    inliers++;
                }
            }
            
            if (inliers > bestInliers) {
                bestInliers = inliers;
                bestLine = line;
            }
        }
        
        return bestLine;
    }

    fitLineToPoints(p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        
        if (Math.abs(dx) < 1e-10) {
            return { type: 'vertical', x: p1.x };
        }
        
        const slope = dy / dx;
        const intercept = p1.y - slope * p1.x;
        
        return { type: 'slope', slope, intercept };
    }

    pointToLineDistance(point, line) {
        if (line.type === 'vertical') {
            return Math.abs(point.x - line.x);
        }
        
        const a = line.slope;
        const b = -1;
        const c = line.intercept;
        
        return Math.abs(a * point.x + b * point.y + c) / Math.sqrt(a * a + b * b);
    }

    computeLineConfidence(points, line) {
        let inliers = 0;
        for (const point of points) {
            const distance = this.pointToLineDistance(point, line);
            if (distance < 2.0) {
                inliers++;
            }
        }
        
        return inliers / points.length;
    }

    mergeParallelWalls(walls, angleTolerance) {
        const merged = [];
        const used = new Set();
        
        for (let i = 0; i < walls.length; i++) {
            if (used.has(i)) continue;
            
            const group = [walls[i]];
            used.add(i);
            
            for (let j = i + 1; j < walls.length; j++) {
                if (used.has(j)) continue;
                
                const angleDiff = this.computeAngleDifference(walls[i].line, walls[j].line);
                if (angleDiff < angleTolerance) {
                    group.push(walls[j]);
                    used.add(j);
                }
            }
            
            // Merge walls in group
            const mergedWall = this.mergeWallGroup(group);
            merged.push(mergedWall);
        }
        
        return merged;
    }

    computeAngleDifference(line1, line2) {
        if (line1.type === 'vertical' && line2.type === 'vertical') {
            return 0;
        }
        
        if (line1.type === 'vertical' || line2.type === 'vertical') {
            return Math.PI / 2;
        }
        
        return Math.abs(Math.atan(line1.slope) - Math.atan(line2.slope));
    }

    mergeWallGroup(walls) {
        // Simple merging - take the wall with highest confidence
        return walls.reduce((best, wall) => 
            wall.confidence > best.confidence ? wall : best
        );
    }

    findWallIntersections(walls) {
        const intersections = [];
        
        for (let i = 0; i < walls.length; i++) {
            for (let j = i + 1; j < walls.length; j++) {
                const intersection = this.computeLineIntersection(walls[i].line, walls[j].line);
                if (intersection) {
                    intersections.push({
                        point: intersection,
                        wall1: walls[i],
                        wall2: walls[j]
                    });
                }
            }
        }
        
        return intersections;
    }

    computeLineIntersection(line1, line2) {
        if (line1.type === 'vertical' && line2.type === 'vertical') {
            return null; // Parallel vertical lines
        }
        
        if (line1.type === 'vertical') {
            const x = line1.x;
            const y = line2.slope * x + line2.intercept;
            return { x, y };
        }
        
        if (line2.type === 'vertical') {
            const x = line2.x;
            const y = line1.slope * x + line1.intercept;
            return { x, y };
        }
        
        if (Math.abs(line1.slope - line2.slope) < 1e-10) {
            return null; // Parallel lines
        }
        
        const x = (line2.intercept - line1.intercept) / (line1.slope - line2.slope);
        const y = line1.slope * x + line1.intercept;
        
        return { x, y };
    }

    computeIntersectionAngle(wall1, wall2) {
        const angle1 = wall1.line.type === 'vertical' ? Math.PI / 2 : Math.atan(wall1.line.slope);
        const angle2 = wall2.line.type === 'vertical' ? Math.PI / 2 : Math.atan(wall2.line.slope);
        
        return Math.abs(angle1 - angle2);
    }

    computeCornerConfidence(intersection) {
        // Higher confidence for perpendicular walls
        const angle = this.computeIntersectionAngle(intersection.wall1, intersection.wall2);
        const perpendicularity = 1 - Math.abs(angle - Math.PI / 2) / (Math.PI / 2);
        
        return (intersection.wall1.confidence + intersection.wall2.confidence) * perpendicularity / 2;
    }

    filterCornerDuplicates(corners) {
        const filtered = [];
        const threshold = 10; // Minimum distance between corners
        
        for (const corner of corners) {
            let isDuplicate = false;
            
            for (const existing of filtered) {
                const distance = Math.sqrt(
                    (corner.point.x - existing.point.x) ** 2 + 
                    (corner.point.y - existing.point.y) ** 2
                );
                
                if (distance < threshold) {
                    isDuplicate = true;
                    if (corner.confidence > existing.confidence) {
                        const index = filtered.indexOf(existing);
                        filtered[index] = corner;
                    }
                    break;
                }
            }
            
            if (!isDuplicate) {
                filtered.push(corner);
            }
        }
        
        return filtered;
    }

    extractBoundary(region) {
        // Extract boundary points from region
        const boundary = [];
        const visited = new Set();
        
        for (const point of region) {
            const key = `${point.x},${point.y}`;
            if (!visited.has(key)) {
                visited.add(key);
                boundary.push(point);
            }
        }
        
        return boundary;
    }

    triangulateRegion(boundary) {
        // Simple triangulation - divide into triangles from centroid
        if (boundary.length < 3) return [];
        
        const centroid = this.computeCentroid(boundary);
        const triangles = [];
        
        for (let i = 0; i < boundary.length; i++) {
            const j = (i + 1) % boundary.length;
            triangles.push([centroid, boundary[i], boundary[j]]);
        }
        
        return triangles;
    }

    computeTriangulatedArea(triangles) {
        return triangles.reduce((total, triangle) => {
            return total + this.computeArea(triangle);
        }, 0);
    }

    computePerimeter(boundary) {
        let perimeter = 0;
        
        for (let i = 0; i < boundary.length; i++) {
            const j = (i + 1) % boundary.length;
            const dx = boundary[j].x - boundary[i].x;
            const dy = boundary[j].y - boundary[i].y;
            perimeter += Math.sqrt(dx * dx + dy * dy);
        }
        
        return perimeter;
    }
}

module.exports = PatternRecognition; 