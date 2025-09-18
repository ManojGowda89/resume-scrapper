import React, { useState } from "react";
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  Paper,
  List,
  ListItem,
  ListItemText,
  Divider,
  CircularProgress,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import axios from "axios";

export default function ResumeJobUpskillApp() {
  const [file, setFile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [upskills, setUpskills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    if (e.target.files.length) {
      setFile(e.target.files[0]);
      setJobs([]);
      setUpskills([]);
      setError("");
    }
  };

  const handleParseAndSuggest = async () => {
    if (!file) {
      setError("Please upload a resume file first");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const response = await axios.post(
        "http://localhost:7000/api/parseResume",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const data = response.data;
      if (data.rawAIResponse) {
        setError("Failed to parse AI response properly, showing raw text.");
        setJobs([]);
        setUpskills([]);
      } else {
        setJobs(data.jobs || []);
        setUpskills(data.upskills || []);
      }
    } catch (err) {
      setError("Failed to parse resume or fetch suggestions");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Typography variant="h4" align="center" gutterBottom>
        Resume Parser & Job / Upskilling Suggestions
      </Typography>
      <Box
        sx={{
          border: "2px dashed grey",
          p: 2,
          mb: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
        onClick={() => document.getElementById("upload-input").click()}
      >
        <input
          type="file"
          id="upload-input"
          accept=".pdf"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        <UploadFileIcon sx={{ mr: 1 }} />
        <Typography>
          {file ? file.name : "Click or drop your Resume PDF file here to upload"}
        </Typography>
      </Box>

      <Box display="flex" justifyContent="center" mb={3}>
        <Button
          variant="contained"
          onClick={handleParseAndSuggest}
          disabled={loading || !file}
        >
          {loading ? <CircularProgress size={24} /> : "Parse Resume & Get Suggestions"}
        </Button>
      </Box>

      {error && (
        <Typography color="error" align="center" mb={3}>
          {error}
        </Typography>
      )}

      {(jobs.length || upskills.length) && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Job Suggestions
              </Typography>
              <List>
                {jobs.length ? (
                  jobs.map((job, idx) => (
                    <React.Fragment key={idx}>
                      <ListItem>
                        <ListItemText
                          primary={job.title}
                          secondary={`${job.company || ""} — ${job.location || ""}`}
                        />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))
                ) : (
                  <Typography>No job suggestions found.</Typography>
                )}
              </List>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Upskilling Videos & Courses
              </Typography>
              <List>
                {upskills.length ? (
                  upskills.map((item, idx) => (
                    <React.Fragment key={idx}>
                      <ListItem
                        component="a"
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        button
                      >
                        <ListItemText primary={item.title} secondary={item.provider || ""} />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))
                ) : (
                  <Typography>No upskilling suggestions found.</Typography>
                )}
              </List>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  );
}
