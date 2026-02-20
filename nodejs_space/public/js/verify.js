const form = document.getElementById('verify-form');
const errorDiv = document.getElementById('error-message');
const successDiv = document.getElementById('success-message');
const verifyBtn = document.getElementById('verify-btn');
const resendBtn = document.getElementById('resend-btn');
const otpInputs = document.querySelectorAll('.otp-input');

// Get user data from sessionStorage
const userName = sessionStorage.getItem('userName');
const userMobile = sessionStorage.getItem('userMobile');
const otpExpiresIn = parseInt(sessionStorage.getItem('otpExpiresIn') || '300', 10);

// Redirect if no user data
if (!userName || !userMobile) {
  window.location.href = '/';
}

// Display mobile number
document.getElementById('mobile-display').textContent = userMobile;

function showError(message) {
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
  successDiv.style.display = 'none';
  setTimeout(() => {
    errorDiv.style.display = 'none';
  }, 5000);
}

function showSuccess(message) {
  successDiv.textContent = message;
  successDiv.style.display = 'block';
  errorDiv.style.display = 'none';
}

function setLoading(loading) {
  if (loading) {
    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<span class="loading"></span> Verifying...';
  } else {
    verifyBtn.disabled = false;
    verifyBtn.textContent = 'Verify & Connect';
  }
}

// OTP Input handling
otpInputs.forEach((input, index) => {
  input.addEventListener('input', (e) => {
    // Only allow numbers
    e.target.value = e.target.value.replace(/\D/g, '');
    
    // Move to next input if filled
    if (e.target.value && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
  });
  
  input.addEventListener('keydown', (e) => {
    // Move to previous input on backspace
    if (e.key === 'Backspace' && !e.target.value && index > 0) {
      otpInputs[index - 1].focus();
    }
  });
  
  input.addEventListener('paste', (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    
    pastedData.split('').forEach((char, i) => {
      if (otpInputs[i]) {
        otpInputs[i].value = char;
      }
    });
    
    if (pastedData.length === 6) {
      otpInputs[5].focus();
    }
  });
});

// OTP Timer
let timeLeft = otpExpiresIn;
const timerDisplay = document.getElementById('time-left');

function updateTimer() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  
  if (timeLeft <= 0) {
    showError('OTP has expired. Please request a new one.');
    verifyBtn.disabled = true;
    return;
  }
  
  timeLeft--;
  setTimeout(updateTimer, 1000);
}

updateTimer();

// Resend Timer
let resendTimeLeft = 60;
const resendTimerDisplay = document.getElementById('resend-timer');

function updateResendTimer() {
  resendTimerDisplay.textContent = resendTimeLeft;
  
  if (resendTimeLeft <= 0) {
    resendBtn.disabled = false;
    resendBtn.innerHTML = 'Resend OTP';
    return;
  }
  
  resendTimeLeft--;
  setTimeout(updateResendTimer, 1000);
}

updateResendTimer();

// Resend OTP
resendBtn.addEventListener('click', async () => {
  resendBtn.disabled = true;
  
  try {
    const response = await fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: userName, mobile: userMobile }),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      showSuccess('New OTP sent successfully!');
      // Reset timers
      timeLeft = otpExpiresIn;
      resendTimeLeft = 60;
      updateResendTimer();
      // Clear OTP inputs
      otpInputs.forEach(input => input.value = '');
      otpInputs[0].focus();
    } else {
      showError(data.message || 'Failed to resend OTP');
      resendBtn.disabled = false;
    }
  } catch (error) {
    showError('Network error. Please try again.');
    resendBtn.disabled = false;
  }
});

// Form submission
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Get OTP from inputs
  const otp = Array.from(otpInputs).map(input => input.value).join('');
  
  if (otp.length !== 6) {
    showError('Please enter the complete 6-digit OTP');
    return;
  }
  
  setLoading(true);
  
  try {
    const response = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mobile: userMobile,
        otp: otp,
      }),
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      // Store session data
      sessionStorage.setItem('sessionData', JSON.stringify(data));
      
      // Redirect to success page
      window.location.href = '/success.html';
    } else {
      showError(data.message || 'Invalid OTP. Please try again.');
      setLoading(false);
      // Clear OTP inputs
      otpInputs.forEach(input => input.value = '');
      otpInputs[0].focus();
    }
  } catch (error) {
    console.error('Error:', error);
    showError('Network error. Please try again.');
    setLoading(false);
  }
});
