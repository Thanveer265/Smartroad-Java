import math
import json
import sys
import os

class GPSDuplicateClustering:
    def __init__(self, eps_meters=15.0, min_samples=1):
        """
        DBSCAN-based spatial clustering for GPS coordinates (Latitude, Longitude).
        eps_meters: Maximum distance (in meters) between two coordinates to be considered in the same neighborhood.
        min_samples: Minimum number of points to form a dense region (cluster).
        """
        self.eps_meters = eps_meters
        self.min_samples = min_samples
        self.earth_radius_meters = 6371000.0  # Earth's radius in meters

    def haversine_distance(self, lat1, lon1, lat2, lon2):
        """
        Calculate the great-circle distance between two points on the Earth's surface
        using the Haversine formula. Returns distance in meters.
        """
        # Convert decimal degrees to radians
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])

        # Haversine formula
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
        c = 2 * math.asin(math.sqrt(a))
        distance = self.earth_radius_meters * c
        return distance

    def _get_neighbors(self, index, data):
        """
        Finds all neighbors of the point at 'index' within eps_meters.
        """
        neighbors = []
        lat1, lon1 = data[index]
        for i, (lat2, lon2) in enumerate(data):
            if i == index:
                continue
            dist = self.haversine_distance(lat1, lon1, lat2, lon2)
            if dist <= self.eps_meters:
                neighbors.append(i)
        return neighbors

    def cluster(self, coordinates):
        """
        Performs DBSCAN clustering on the given list of coordinates.
        coordinates: List of dicts or tuples e.g., [(lat, lon), ...] or [{'latitude': lat, 'longitude': lon}, ...]
        Returns:
            list: List of cluster IDs corresponding to input coordinates. 
                  -1 represents noise (no duplicates/unclustered).
                  0, 1, 2... represent cluster indices.
        """
        # Parse inputs to (lat, lon) list
        data = []
        for coord in coordinates:
            if isinstance(coord, dict):
                data.append((float(coord.get('latitude', coord.get('lat', 0.0))), 
                             float(coord.get('longitude', coord.get('lon', 0.0)))))
            elif isinstance(coord, (list, tuple)) and len(coord) >= 2:
                data.append((float(coord[0]), float(coord[1])))
            else:
                raise ValueError("Coordinates must be a list of dicts with 'latitude'/'longitude' or tuples/lists of (lat, lon)")

        n_points = len(data)
        labels = [-2] * n_points  # -2 means unvisited
        cluster_id = 0

        for i in range(n_points):
            if labels[i] != -2:
                continue
            
            neighbors = self._get_neighbors(i, data)
            
            # If the number of neighbors is less than min_samples (excluding the point itself), label as noise
            if len(neighbors) + 1 < self.min_samples:
                labels[i] = -1  # Noise / Unclustered
            else:
                # Start a new cluster
                labels[i] = cluster_id
                
                # Expand cluster
                queue = list(neighbors)
                idx = 0
                while idx < len(queue):
                    neighbor_index = queue[idx]
                    
                    if labels[neighbor_index] == -1:  # Noise becomes border point
                        labels[neighbor_index] = cluster_id
                    elif labels[neighbor_index] == -2:  # Unvisited
                        labels[neighbor_index] = cluster_id
                        # Find neighbors of this neighbor
                        new_neighbors = self._get_neighbors(neighbor_index, data)
                        if len(new_neighbors) + 1 >= self.min_samples:
                            # Add new neighbors to the queue if they are not already in it
                            for n in new_neighbors:
                                if n not in queue and n != i:
                                    queue.append(n)
                    idx += 1
                cluster_id += 1

        return labels

    def process_reports(self, reports):
        """
        Takes a list of report dicts (each containing lat, lon, and id),
        runs DBSCAN clustering, and flags duplicates.
        Each duplicate report is assigned a duplicate_group_id.
        """
        if not reports:
            return []

        coords = []
        for r in reports:
            coords.append({
                'latitude': r.get('latitude', r.get('lat', 0.0)),
                'longitude': r.get('longitude', r.get('lon', 0.0))
            })

        cluster_labels = self.cluster(coords)

        # Build output structure
        processed_reports = []
        for idx, report in enumerate(reports):
            label = cluster_labels[idx]
            rep_copy = dict(report)
            if label == -1:
                rep_copy['is_duplicate'] = False
                rep_copy['duplicate_group_id'] = None
            else:
                rep_copy['is_duplicate'] = True
                rep_copy['duplicate_group_id'] = f"cluster_{label}"
            processed_reports.append(rep_copy)

        return processed_reports

if __name__ == "__main__":
    # Self-test example
    test_reports = [
        {"id": 1, "latitude": 12.971598, "longitude": 77.594562, "description": "Pothole at Central Library"},
        {"id": 2, "latitude": 12.971610, "longitude": 77.594570, "description": "Duplicate pothole entry near library"},
        {"id": 3, "latitude": 12.971585, "longitude": 77.594550, "description": "Another duplicate near library"},
        {"id": 4, "latitude": 12.978900, "longitude": 77.640100, "description": "Pothole at Indiranagar Metro"},
        {"id": 5, "latitude": 12.978920, "longitude": 77.640085, "description": "Duplicate at Indiranagar Metro"},
        {"id": 6, "latitude": 13.035800, "longitude": 77.597000, "description": "Isolated pothole in Hebbal"}
    ]

    clusterer = GPSDuplicateClustering(eps_meters=15.0, min_samples=2)
    results = clusterer.process_reports(test_reports)

    print("GPS Spatial Clustering Results:")
    print(json.dumps(results, indent=2))
