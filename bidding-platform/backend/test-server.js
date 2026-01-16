const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Test Server Active'));
const PORT = 5001;
app.listen(PORT, () => {
    console.log(`Test Server running on port ${PORT}`);
    // Prevent exit
    setInterval(() => {
        console.log('Heartbeat...');
    }, 5000);
});
