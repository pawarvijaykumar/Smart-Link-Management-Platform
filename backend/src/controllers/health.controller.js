export const getHealth = (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
};
/*
1. Receives a health-check API request.
2. Returns HTTP status 200 if the server responds.
3. Sends the message "Server is running".
4. Sends the current date and time.
*/