document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');
    
    // Prevent right-click context menu
    document.addEventListener('contextmenu', function(e) {
        e.preventDefault();
    });

    // Floating cards animation
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        const maxMove = 50;
        card.style.setProperty('--move-x1', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-y1', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-x2', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-y2', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-x3', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-y3', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-x4', `${Math.random() * maxMove - maxMove / 2}px`);
        card.style.setProperty('--move-y4', `${Math.random() * maxMove - maxMove / 2}px`);
    });

    // Theme toggle functionality
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = themeToggle.querySelector('.theme-icon');
    
    if (themeToggle) {
        // Load saved theme (don't use localStorage for online hosting)
        const savedTheme = 'dark'; // Default theme
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);

        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            themeIcon.removeAttribute("style");
            updateThemeIcon(newTheme);
        });
        
        function updateThemeIcon(theme) {
            themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
        }
    }

    // Navigation click handling
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSection = this.getAttribute('href').substring(1);
            showSection(targetSection);
            updateNavigation(targetSection);
        });
    });

    // MAIN STUDENT FORM SUBMISSION WITH REAL API CALL
    const studentForm = document.getElementById('studentForm');
    if (studentForm) {
        studentForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            console.log('Form submission started');
            
            // Get the submit button and disable it
            const submitBtn = document.querySelector('.submit-btn');
            const originalText = submitBtn.innerHTML;
            
            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Processing... <span>⏳</span>';
            submitBtn.style.opacity = '0.7';
            submitBtn.style.cursor = 'not-allowed';

            try {
                // Validate form first
                if (!validateStudentForm()) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                    submitBtn.style.opacity = '1';
                    submitBtn.style.cursor = 'pointer';
                    return;
                }

                // Get form values using the correct field names
                const hours_studied = document.querySelector('[name="studyHours"]').value;
                const previous_scores = document.querySelector('[name="previousScore"]').value;
                const extracurricular_activities = document.querySelector('[name="activityLevel"]').value;
                const sleep_hours = document.querySelector('[name="sleepHours"]').value;
                const sample_papers = document.querySelector('[name="practicePapers"]').value;
                const attendance = document.querySelector('[name="attendance"]').value;
                const motivation_level = document.querySelector('[name="motivation"]').value;
                
                console.log('Form values:', {
                    hours_studied,
                    previous_scores,
                    extracurricular_activities,
                    sleep_hours,
                    sample_papers,
                    attendance,
                    motivation_level
                });
                
                // Make API call
                const response = await fetch('/process', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        hours_studied: parseInt(hours_studied) || 0,
                        previous_scores: parseInt(previous_scores) || 0,
                        extracurricular_activities: extracurricular_activities || 'No',
                        sleep_hours: parseInt(sleep_hours) || 0,
                        sample_papers: parseInt(sample_papers) || 0,
                        attendance: parseInt(attendance) || 0,
                        motivation_level: parseInt(motivation_level) || 0
                    })
                });

                console.log('API call made, status:', response.status);

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                console.log('Received data:', data);

                if (data.status === 'error') {
                    throw new Error(data.error || 'Unknown error occurred');
                }

                // Apply bounds checking to PI and GPA values
                let pi = parseFloat(data.performance_index) || 0;
                let gpa = parseFloat(data.gpa) || 0;
                
                // Bound PI between 0 and 100
                pi = Math.max(0, Math.min(100, pi));
                
                // Bound GPA between 0 and 4
                gpa = Math.max(0, Math.min(4, gpa));

                // Calculate dropout risk based on performance index
                let dropoutRisk = 0;
                let riskLevel = 'Unknown';
                let riskFactors = [];
                
                const attendanceVal = parseFloat(attendance) || 0;
                
                // Calculate risk based on multiple factors
                if (attendanceVal < 33 || pi < 40) {
                    dropoutRisk = Math.max(80, 100 - pi);
                    riskLevel = 'High';
                    riskFactors = attendanceVal < 33 ? 
                        ['Attendance below critical threshold', 'Low performance index'] : 
                        ['Low performance index', 'High risk of academic failure'];
                } else if (attendanceVal < 70 || pi < 65) {
                    dropoutRisk = Math.max(30, 100 - pi);
                    riskLevel = 'Medium';
                    riskFactors = ['Moderate performance concerns', 'Regular monitoring recommended'];
                } else {
                    dropoutRisk = Math.max(0, 100 - pi);
                    riskLevel = 'Low';
                    riskFactors = [];
                }

                const predictions = {
                    grade: gpa,
                    confidence: pi,
                    dropoutRisk: dropoutRisk,
                    riskLevel: riskLevel,
                    riskFactors: riskFactors,
                    academicWeight: '57', // Based on your model features
                    behavioralWeight: '29',
                    environmentalWeight: '14'
                };

                // Update displays
                updatePredictionDisplay(predictions);
                updateAnalysisDisplay(predictions);
                updateProgressBars(gpa, pi);
                
                // Navigate to results
                showSection('prediction');
                updateNavigation('prediction');
                
                console.log('Process completed successfully');
                
            } catch (error) {
                console.error('Error:', error);
                alert(`Error processing data: ${error.message}. Please try again.`);
            } finally {
                // Re-enable the button
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                submitBtn.style.opacity = '1';
                submitBtn.style.cursor = 'pointer';
            }
        });

        // Real-time validation on input change
        studentForm.querySelectorAll('input, select').forEach(input => {
            input.addEventListener('input', () => validateStudentForm());
        });
    }

    // Contact Form validation and submission
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateContactForm()) {
                const formData = new FormData(contactForm);
                const data = Object.fromEntries(formData);
                console.log('Contact Form Submission:', data);
                alert('Thank you for your message! We will get back to you soon.');
                contactForm.reset();
                clearFormErrors(contactForm);
            }
        });

        // Real-time validation on input change
        contactForm.querySelectorAll('input, textarea').forEach(input => {
            input.addEventListener('input', () => validateContactForm());
        });
    }

    // Motivation slider
    const motivationSlider = document.getElementById('motivation');
    const motivationValue = document.getElementById('motivationValue');
    
    if (motivationSlider && motivationValue) {
        motivationSlider.addEventListener('input', function() {
            motivationValue.textContent = this.value;
        });
    }

    // Dynamic menu update on scroll
    window.addEventListener('scroll', function() {
        let currentSection = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 200;
            const sectionHeight = section.offsetHeight;
            if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
                currentSection = section.getAttribute('id');
            }
        });

        if (currentSection) {
            updateNavigation(currentSection);
        }
    });

    // Student Form validation function
    function validateStudentForm() {
        let isValid = true;
        clearFormErrors(studentForm);

        const validations = [
            { id: 'name', regex: /^[A-Za-z\s]{2,}$/, message: 'Name must contain only letters and spaces, at least 2 characters' },
            { id: 'age', regex: /^(1[0-9]|2[0-9]|30)$/, message: 'Age must be between 10 and 30' },
            { id: 'year', regex: /^[1-3]$/, message: 'Year must be between 1 and 3' },
            { id: 'previousScore', regex: /^(100|[0-9]?[0-9])$/, message: 'Previous score must be between 0 and 100' },
            { id: 'attendanceRate', regex: /^(100|[0-9]?[0-9])$/, message: 'Attendance rate must be between 0 and 100%' },
            { id: 'studyHours', regex: /^(1[0-6][0-8]|[0-9]?[0-9])$/, message: 'Study hours must be between 0 and 168' }
        ];

        validations.forEach(({ id, regex, message }) => {
            const input = studentForm.querySelector(`#${id}`);
            if (input && input.value && !regex.test(input.value)) {
                showError(input, message);
                isValid = false;
            }
        });

        return isValid;
    }

    // Contact Form validation function
    function validateContactForm() {
        let isValid = true;
        clearFormErrors(contactForm);

        const validations = [
            { id: 'contactName', regex: /^[A-Za-z\s]{2,}$/, message: 'Name must contain only letters and spaces, at least 2 characters' },
            { id: 'email', regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email address' },
            { id: 'message', regex: /^.{10,500}$/, message: 'Message must be between 10 and 500 characters' }
        ];

        validations.forEach(({ id, regex, message }) => {
            const input = contactForm.querySelector(`#${id}`);
            if (input && input.value && !regex.test(input.value)) {
                showError(input, message);
                isValid = false;
            }
        });

        return isValid;
    }

    // Show error message for a form input
    function showError(input, message) {
        const formGroup = input.closest('.form-group');
        formGroup.classList.add('error');
        const existingError = formGroup.querySelector('.error-message');
        if (!existingError) {
            const errorMessage = document.createElement('span');
            errorMessage.className = 'error-message';
            errorMessage.textContent = message;
            formGroup.appendChild(errorMessage);
        }
    }

    // Clear all error messages and states from a form
    function clearFormErrors(form) {
        form.querySelectorAll('.form-group.error').forEach(group => {
            group.classList.remove('error');
            const errorMessage = group.querySelector('.error-message');
            if (errorMessage) errorMessage.remove();
        });
    }
});

// Progress bars update function
function updateProgressBars(predictedGrade, confidence) {
    const gradeProgress = document.getElementById('gradeProgress');
    const confidenceProgress = document.getElementById('confidenceProgress');

    if (gradeProgress && predictedGrade !== undefined && predictedGrade !== null) {
        // Assuming predictedGrade is on a 4.0 scale, convert to percentage
        const gradePercentage = Math.min(100, Math.max(0, (predictedGrade / 4) * 100));
        gradeProgress.style.width = `${gradePercentage}%`;
    }

    if (confidenceProgress && confidence !== undefined && confidence !== null) {
        // Confidence is already in percentage (0-100)
        const confidencePercentage = Math.min(100, Math.max(0, confidence));
        confidenceProgress.style.width = `${confidencePercentage}%`;
    }
}

// Section navigation functions
function showSection(sectionId) {
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
        smoothScrollToSection(sectionId);
    }
}

function updateNavigation(sectionId) {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + sectionId) {
            link.classList.add('active');
        }
    });
}

function updatePredictionDisplay(predictions) {
    const predictedGradeEl = document.getElementById('predictedGrade');
    const confidenceEl = document.getElementById('confidence');
    
    if (predictedGradeEl) {
        predictedGradeEl.textContent = predictions.grade ? predictions.grade.toFixed(2) : '0';
    }
    if (confidenceEl) {
        confidenceEl.textContent = predictions.confidence ? predictions.confidence.toFixed(1) : '0';
    }
    
    const gradeProgress = document.getElementById('gradeProgress');
    const confidenceProgress = document.getElementById('confidenceProgress');
    
    if (gradeProgress) {
        gradeProgress.style.width = predictions.grade ? (predictions.grade / 4 * 100) + '%' : '0%';
    }
    if (confidenceProgress) {
        confidenceProgress.style.width = predictions.confidence ? predictions.confidence + '%' : '0%';
    }
    
    const academicWeight = document.getElementById('academicWeight');
    const behavioralWeight = document.getElementById('behavioralWeight');
    const environmentalWeight = document.getElementById('environmentalWeight');
    
    if (academicWeight) academicWeight.textContent = predictions.academicWeight ? predictions.academicWeight + '%' : '--';
    if (behavioralWeight) behavioralWeight.textContent = predictions.behavioralWeight ? predictions.behavioralWeight + '%' : '--';
    if (environmentalWeight) environmentalWeight.textContent = predictions.environmentalWeight ? predictions.environmentalWeight + '%' : '--';
}

function updateAnalysisDisplay(predictions) {
    const riskPercentage = document.getElementById('riskPercentage');
    const riskLevel = document.getElementById('riskLevel');
    const riskDescription = document.getElementById('riskDescription');
    const riskFill = document.getElementById('riskFill');
    
    if (riskPercentage) {
        riskPercentage.textContent = predictions.dropoutRisk ? predictions.dropoutRisk.toFixed(0) + '%' : '--';
    }
    
    if (riskLevel) {
        riskLevel.textContent = predictions.riskLevel ? predictions.riskLevel + ' Risk' : '-- Risk';
    }
    
    if (riskDescription) {
        const descriptions = {
            'Low': 'Student shows positive indicators for academic success',
            'Medium': 'Some risk factors identified - monitoring recommended',
            'High': 'Multiple risk factors present - immediate intervention needed',
            'Unknown': 'Complete analysis to see dropout risk assessment'
        };
        riskDescription.textContent = descriptions[predictions.riskLevel] || descriptions['Unknown'];
    }
    
    if (riskFill) {
        const riskColor = predictions.riskLevel === 'High' ? '#ef4444' : 
                         predictions.riskLevel === 'Medium' ? '#f59e0b' : 
                         predictions.riskLevel === 'Low' ? '#10b981' : '#6b7280';
        riskFill.style.background = predictions.dropoutRisk ? 
            `conic-gradient(${riskColor} ${predictions.dropoutRisk * 3.6}deg, #e5e7eb 0deg)` : 
            `conic-gradient(#6b7280 0deg, #e5e7eb 0deg)`;
    }
    
    const riskFactorsList = document.getElementById('riskFactorsList');
    if (riskFactorsList && predictions.riskFactors && predictions.riskFactors.length > 0) {
        const factorsHTML = predictions.riskFactors.map(factor => 
            `<div class="risk-factor-item">
                <span class="risk-indicator">⚠️</span>
                <span>${factor}</span>
            </div>`
        ).join('');
        riskFactorsList.innerHTML = `<div class="risk-factors-grid">${factorsHTML}</div>`;
    } else if (riskFactorsList) {
        riskFactorsList.innerHTML = '<div class="positive-indicator">✅ No major risk factors identified</div>';
    }
}

function smoothScrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}