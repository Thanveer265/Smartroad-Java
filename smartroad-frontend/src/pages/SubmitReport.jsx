import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import api from '../services/api';
import { Upload, Navigation, Sparkles, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';

export default function SubmitReport() {
  const navigate = useNavigate();

  // Form Fields
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [streetName, setStreetName] = useState('');
  const [description, setDescription] = useState('');
  const [wardId, setWardId] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [inputMethod, setInputMethod] = useState('MANUAL');

  // Wards list
  const [wards, setWards] = useState([]);

  // States for CV analysis preview
  const [cvAnalyzing, setCvAnalyzing] = useState(false);
  const [cvResponse, setCvResponse] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchWards = async () => {
      try {
        const response = await api.get('/wards');
        setWards(response.data);
        if (response.data.length > 0) {
          setWardId(response.data[0].wardId.toString());
        }
      } catch (e) {
        console.error('Wards list failed to load:', e);
      }
    };
    fetchWards();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
      setCvResponse(null); // Reset analysis on image change
    }
  };

  // Run Real-time CV Pre-analysis before submitting
  const runCvAnalysis = async () => {
    if (!image) {
      toast.warning('Please select or drop an image file first.');
      return;
    }

    setCvAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('image', image);

      const response = await api.post('/detect/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      setCvResponse(response.data);
      if (response.data.detected) {
        toast.success(`AI detection complete! Severity: ${response.data.severity}`);
      } else {
        toast.warn('AI Analysis did not detect any clear potholes in the image.');
      }
    } catch (e) {
      console.error(e);
      toast.error('AI Computer Vision analysis failed.');
    } finally {
      setCvAnalyzing(false);
    }
  };

  // Auto-fetch Coordinates
  const fetchCoordinates = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }

    toast.info('Fetching GPS coordinates…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setInputMethod('CAMERA_SCAN');
        toast.success('GPS coordinates retrieved successfully.');
      },
      () => {
        // Fallback: mock Mumbai coordinates
        const mockLat = (19.05 + Math.random() * 0.1).toFixed(6);
        const mockLng = (72.82 + Math.random() * 0.08).toFixed(6);
        setLatitude(mockLat);
        setLongitude(mockLng);
        setInputMethod('CAMERA_SCAN');
        toast.info('Mocking GPS coordinates for local testing.');
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) {
      toast.error('Pothole image is required.');
      return;
    }
    if (!streetName) {
      toast.error('Street address is required.');
      return;
    }
    if (!latitude || !longitude) {
      toast.error('GPS coordinates are required. Click "Use GPS Location" to auto-fill.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('image', image);
      formData.append('latitude', parseFloat(latitude));
      formData.append('longitude', parseFloat(longitude));
      formData.append('streetName', streetName);
      formData.append('wardId', parseInt(wardId));
      formData.append('description', description);
      formData.append('inputMethod', inputMethod);

      const response = await api.post('/report/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(`Incident reported successfully (Report ID: SR-${response.data.reportId})!`);
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || 'Failed to submit report. Please try again.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper title="Report Incident">
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit Road Incident</h1>
          <p className="page-subtitle">Upload pothole image for instant AI analysis and dispatch.</p>
        </div>
      </div>

      <div className="grid grid-60-40">
        
        {/* Left Column: Form Details */}
        <GlassCard>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} /> Incident Details
            </h3>

            {/* Address */}
            <div className="form-group">
              <label htmlFor="submit-street" className="form-label">Street Address / Landmark</label>
              <input
                id="submit-street"
                name="streetName"
                type="text"
                className="form-input"
                placeholder="e.g. Linking Road, near KFC block"
                value={streetName}
                onChange={(e) => setStreetName(e.target.value)}
                required
                autoComplete="street-address"
                spellCheck={false}
              />
            </div>

            {/* Grid for Ward and Coordinates */}
            <div className="grid grid-2" style={{ gap: 16, marginBottom: 0 }}>
              {/* Ward */}
              <div className="form-group">
                <label htmlFor="submit-ward" className="form-label">Municipal Ward</label>
                <select
                  id="submit-ward"
                  name="wardId"
                  className="form-select"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  required
                  autoComplete="off"
                >
                  {wards.map((w) => (
                    <option key={w.wardId} value={w.wardId}>
                      {w.wardName}
                    </option>
                  ))}
                </select>
              </div>

              {/* GPS coordinates fetch trigger */}
              <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={fetchCoordinates}
                  style={{ width: '100%', height: 42, gap: 8 }}
                >
                  <Navigation size={14} aria-hidden="true" /> Use GPS Location
                </button>
              </div>
            </div>

            {/* Lat / Long Fields */}
            <div className="grid grid-2" style={{ gap: 16, marginBottom: 0 }}>
              <div className="form-group">
                <label htmlFor="submit-lat" className="form-label">Latitude</label>
                <input
                  id="submit-lat"
                  name="latitude"
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="e.g. 19.062800"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  required
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="submit-lng" className="form-label">Longitude</label>
                <input
                  id="submit-lng"
                  name="longitude"
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="e.g. 72.846200"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  required
                  autoComplete="off"
                />
              </div>
            </div>

            {/* Description */}
            <div className="form-group">
              <label htmlFor="submit-desc" className="form-label">Descriptive Comments</label>
              <textarea
                id="submit-desc"
                name="description"
                className="form-input"
                placeholder="Describe details: pothole depth, traffic obstruction details, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ minHeight: 80, resize: 'vertical' }}
                autoComplete="off"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', height: 46 }}
              disabled={submitting}
            >
              {submitting ? 'Submitting Incident Record…' : 'Submit Report'}
            </button>
          </form>
        </GlassCard>

        {/* Right Column: Image Upload & Real-Time CV Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Uploader Box */}
          <GlassCard style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Image Attachment</h3>
            <div
              style={{
                border: '2px dashed rgba(140, 176, 102, 0.25)',
                borderRadius: 16,
                padding: '30px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                background: 'rgba(140, 176, 102, 0.01)',
                position: 'relative',
                transition: 'border-color 0.2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.5)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.25)')}
            >
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 0,
                  cursor: 'pointer',
                }}
              />
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Incident Preview"
                  style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 8 }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <Upload size={36} color="#8CB066" />
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#ECD6AD' }}>Click or drop photo here</span>
                  <span style={{ fontSize: 11, color: '#A9B8A5' }}>Supported formats: JPG, PNG, WEBP</span>
                </div>
              )}
            </div>

            {image && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: 16, gap: 8, height: 42 }}
                onClick={runCvAnalysis}
                disabled={cvAnalyzing}
              >
                <Sparkles size={16} className="text-cyan" aria-hidden="true" />
                {cvAnalyzing ? 'AI Analysis processing…' : 'Run CV Pre-Analysis'}
              </button>
            )}
          </GlassCard>

          {/* AI CV Response Panel */}
          {(cvResponse || cvAnalyzing) && (
            <GlassCard style={{ padding: 20, border: '1px solid rgba(98, 130, 63, 0.25)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#62823F', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} aria-hidden="true" /> Computer Vision Feedback
              </h3>

              {cvAnalyzing ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '20px 0' }}>
                  <div style={{
                    width: 32, height: 32,
                    border: '3px solid rgba(98, 130, 63, 0.2)',
                    borderTopColor: '#62823F',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <span style={{ fontSize: 13, color: '#A9B8A5' }}>Processing image contours & edge vectors…</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 10 }}>
                    <span style={{ fontSize: 13, color: '#A9B8A5' }}>Pothole Detected:</span>
                    <strong style={{ color: cvResponse.detected ? '#8CB066' : '#ECD6AD', fontSize: 14 }}>
                      {cvResponse.detected ? 'YES' : 'NO'}
                    </strong>
                  </div>

                  {cvResponse.detected && (
                    <>
                      {/* Annotated image thumbnail */}
                      <div>
                        <div style={{ fontSize: 12, color: '#A9B8A5', marginBottom: 8 }}>ANNOTATED FRAME OUTPUT:</div>
                        <img
                          src={`http://localhost:8080${cvResponse.annotatedImagePath}`}
                          alt="Annotated Pothole Preview"
                          style={{ width: '100%', maxHeight: 180, objectFit: 'contain', borderRadius: 8, border: '1px solid rgba(255, 120, 0, 0.4)' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                        <div>
                          <div style={{ color: '#A9B8A5' }}>Severity Level</div>
                          <div style={{ marginTop: 4 }}><SeverityBadge severity={cvResponse.severity} /></div>
                        </div>
                        <div>
                          <div style={{ color: '#A9B8A5' }}>Confidence Rating</div>
                          <div style={{ fontWeight: 700, color: '#ECD6AD', marginTop: 4 }}>
                            {(cvResponse.confidence * 100).toFixed(1)}%
                          </div>
                        </div>
                        <div>
                          <div style={{ color: '#A9B8A5' }}>Contour Area Size</div>
                          <div style={{ fontWeight: 700, color: '#ECD6AD', marginTop: 4 }}>
                            {Math.round(cvResponse.contourArea)} px²
                          </div>
                        </div>
                        <div>
                          <div style={{ color: '#A9B8A5' }}>Edge Pixel Density</div>
                          <div style={{ fontWeight: 700, color: '#ECD6AD', marginTop: 4 }}>
                            {(cvResponse.edgeDensity * 100).toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </GlassCard>
          )}

        </div>
      </div>
    </PageWrapper>
  );
}
