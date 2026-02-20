const form = document.getElementById('login-form');
const errorDiv = document.getElementById('error-message');
const submitBtn = document.getElementById('submit-btn');

function showError(message) {
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
  setTimeout(() => {
    errorDiv.style.display = 'none';
  }, 5000);
}

function setLoading(loading) {
  if (loading) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> Sending OTP...';
  } else {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Get OTP';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const name = document.getElementById('name').value.trim();
  const mobile = document.getElementById('mobile').value.trim();
  
  // Validate inputs
  if (name.length < 2) {
    showError('Please enter a valid name (minimum 2 characters)');
    return;
  }
  
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    showError('Please enter a valid 10-digit mobile number');
    return;
  }
  
  setLoading(true);
  
  try {
    const response = await fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, mobile }),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      // Store user data in sessionStorage
      sessionStorage.setItem('userName', name);
      sessionStorage.setItem('userMobile', mobile);
      sessionStorage.setItem('otpExpiresIn', data.expiresIn);
      
      // Redirect to verify page
      window.location.href = '/verify.html';
    } else {
      showError(data.message || 'Failed to send OTP. Please try again.');
      setLoading(false);
    }
  } catch (error) {
    console.error('Error:', error);
    showError('Network error. Please check your connection and try again.');
    setLoading(false);
  }
});

// Only allow numbers in mobile input
document.getElementById('mobile').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
});
