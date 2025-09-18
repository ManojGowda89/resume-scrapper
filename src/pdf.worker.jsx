import React, { useState } from 'react';

// Lazy-load pdf.js and set up the worker path
const getPDFjsLib = async () => {
  const pdfjsLib = await import('pdfjs-dist/build/pdf');
  pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.js'; // Ensure pdf.worker.js is in public folder
  return pdfjsLib;
};

// Parse the PDF file text
const parsePDF = async (file) => {
  const pdfjsLib = await getPDFjsLib();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const typedarray = new Uint8Array(reader.result);
        const doc = await pdfjsLib.getDocument(typedarray).promise;
        let text = '';
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map(item => item.str).join(' ') + ' ';
        }
        resolve(text);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
};

const perplexityModels = [
  { value: 'sonar-pro', label: 'Sonar Pro' },
  { value: 'sonar-small', label: 'Sonar Small' },
  { value: 'sonar-medium', label: 'Sonar Medium' },
];

export default function App() {
  const [pdfText, setPdfText] = useState('');
  const [jobs, setJobs] = useState([]);
  const [videos, setVideos] = useState([]);
  const [model, setModel] = useState('sonar-pro');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  const handleUpload = async (e) => {
    setError('');
    setPdfText('');
    setJobs([]);
    setVideos([]);
    setFileName('');
    const file = e.target.files && e.target.files[0];
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      return;
    }
    setFileName(file.name);
    setLoading(true);
    try {
      const text = await parsePDF(file);
      setPdfText(text);
    } catch {
      setError('Failed to parse PDF. Please check the file.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async () => {
    setError('');
    setJobs([]);
    setVideos([]);
    if (!pdfText || pdfText.length < 100) {
      setError('Resume text is too short or missing. Upload a proper resume PDF.');
      return;
    }
    setLoading(true);
    try {
      const prompt = `Parse this resume text and suggest relevant software developer jobs and recommend YouTube videos for upskilling. Resume: ${pdfText}`;
      const res = await fetch('https://api.perplexity.ai/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer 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',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await res.json();
      const out = data.choices?.[0]?.message?.content || '';
      const [jobListRaw, videoListRaw] = out.split(/Upskilling:|Upskill:|YouTube:/i);
      setJobs(jobListRaw ? jobListRaw.split('\n').filter(l => l.trim()) : []);
      setVideos(videoListRaw ? videoListRaw.split('\n').filter(l => l.trim()) : []);
    } catch {
      setError('Error fetching suggestions from API. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', fontFamily: 'Arial, sans-serif', padding: 20 }}>
      <h2>Resume Parser & Job/Upskilling Finder (Powered by Perplexity)</h2>

      <input type="file" accept="application/pdf" onChange={handleUpload} />
      {fileName && <div style={{ marginTop: 8 }}>Selected File: <strong>{fileName}</strong></div>}

      <div style={{ margin: '20px 0' }}>
        <label htmlFor="model-select">Select Model:&nbsp;</label>
        <select
          id="model-select"
          value={model}
          onChange={e => setModel(e.target.value)}
          disabled={loading}
          style={{ padding: '5px 10px' }}
        >
          {perplexityModels.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button
          onClick={fetchSuggestions}
          disabled={loading || !pdfText}
          style={{ marginLeft: 16, padding: '6px 18px', fontWeight: 'bold', cursor: loading || !pdfText ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Processing...' : 'Get Job & Upskilling Suggestions'}
        </button>
      </div>

      {error && <div style={{ color: 'red', marginBottom: 20 }}>{error}</div>}

      {pdfText && (
        <div style={{
          backgroundColor: '#f9f9f9',
          border: '1px solid #ddd',
          fontSize: 13,
          color: '#555',
          whiteSpace: 'pre-wrap',
          maxHeight: 120,
          overflowY: 'auto',
          marginBottom: 20,
          padding: 12,
        }}>
          <strong>Parsed Resume Preview:</strong> {pdfText.slice(0, 700)}{pdfText.length > 700 ? '...' : ''}
        </div>
      )}

      <div style={{ display: 'flex', gap: 40 }}>
        <div style={{ flex: 1 }}>
          <h3>Job Suggestions</h3>
          {jobs.length ? (
            <ul>{jobs.map((job, i) => <li key={i}>{job}</li>)}</ul>
          ) : <p style={{ color: '#888' }}>No job suggestions yet.</p>}
        </div>
        <div style={{ flex: 1 }}>
          <h3>Upskilling / YouTube Videos</h3>
          {videos.length ? (
            <ul>{videos.map((vid, i) => <li key={i}>{vid}</li>)}</ul>
          ) : <p style={{ color: '#888' }}>No upskilling resources yet.</p>}
        </div>
      </div>

      <footer style={{ marginTop: 40, fontSize: 12, color: '#999' }}>
        * Upload a detailed PDF resume for best suggestions. Powered by Perplexity AI.
      </footer>
    </div>
  );
}
