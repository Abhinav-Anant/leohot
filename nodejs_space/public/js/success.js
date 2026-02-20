// Get session data from sessionStorage
const sessionDataStr = sessionStorage.getItem('sessionData');

if (!sessionDataStr) {
  window.location.href = '/';
}

try {
  const sessionData = JSON.parse(sessionDataStr);
  
  // Display user info
  document.getElementById('user-name').textContent = sessionData.user?.name || 'N/A';
  document.getElementById('user-mobile').textContent = sessionData.user?.mobile || 'N/A';
  
  // Calculate and display session duration
  const durationHours = Math.floor(sessionData.sessionDuration / 3600);
  document.getElementById('session-duration').textContent = `${durationHours} hours`;
  
  // Calculate valid until time
  const validUntil = new Date(Date.now() + sessionData.sessionDuration * 1000);
  const formattedTime = validUntil.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  document.getElementById('valid-until').textContent = formattedTime;
  
  // Clear sensitive session storage after displaying
  setTimeout(() => {
    sessionStorage.clear();
  }, 2000);
  
} catch (error) {
  console.error('Error parsing session data:', error);
  window.location.href = '/error.html?message=Invalid session data';
}
