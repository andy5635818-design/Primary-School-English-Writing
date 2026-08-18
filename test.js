fetch('http://localhost:3000/api/generate-story', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({grade: "3", words: ["apple"]})
}).then(r => r.text()).then(console.log);
