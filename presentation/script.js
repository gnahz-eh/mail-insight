// === PRESENTATION JAVASCRIPT ===

let currentSlideIndex = 0;
let totalSlides = 0;
let isFullscreen = false;

// Initialize presentation
document.addEventListener('DOMContentLoaded', function() {
    initializePresentation();
    setupKeyboardNavigation();
    setupTouchNavigation();
    setupAutoProgress();
    setupFormatterTabs();
});

function initializePresentation() {
    const slides = document.querySelectorAll('.slide');
    totalSlides = slides.length;
    document.getElementById('totalSlides').textContent = totalSlides;
    
    // Initialize slide visibility
    showSlide(0);
    
    // Initialize interactive elements
    initializeCharts();
    initializeAnimations();
}

// === FORMATTER TAB FUNCTIONALITY ===
function setupFormatterTabs() {
    // Initialize first tab as active if formatter slide exists
    const jsonBeforeTab = document.getElementById('json-before');
    const jsonAfterTab = document.getElementById('json-after');
    const codeBeforeTab = document.getElementById('code-before');
    const codeAfterTab = document.getElementById('code-after');
    
    if (jsonBeforeTab) {
        jsonBeforeTab.classList.add('active');
        if (jsonAfterTab) jsonAfterTab.classList.remove('active');
        if (codeBeforeTab) codeBeforeTab.classList.remove('active');
        if (codeAfterTab) codeAfterTab.classList.remove('active');
    }
}

function showTab(tabId) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    const selectedTab = document.getElementById(tabId);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to clicked button
    if (event && event.target) {
        event.target.classList.add('active');
    }
}

function showSlide(index) {
    const slides = document.querySelectorAll('.slide');
    
    if (index < 0 || index >= slides.length) return;
    
    // Hide current slide
    slides.forEach((slide, i) => {
        slide.classList.remove('active');
        if (i === index) {
            setTimeout(() => {
                slide.classList.add('active');
                triggerSlideAnimations(slide);
            }, 100);
        }
    });
    
    currentSlideIndex = index;
    document.getElementById('currentSlide').textContent = currentSlideIndex + 1;
    
    // Update navigation buttons
    updateNavigationButtons();
    
    // Trigger slide-specific initialization
    initializeSlideSpecificFeatures(index);
}

function nextSlide() {
    if (currentSlideIndex < totalSlides - 1) {
        showSlide(currentSlideIndex + 1);
    }
}

function previousSlide() {
    if (currentSlideIndex > 0) {
        showSlide(currentSlideIndex - 1);
    }
}

function updateNavigationButtons() {
    const prevBtn = document.querySelector('.nav-btn.prev');
    const nextBtn = document.querySelector('.nav-btn.next');
    
    prevBtn.disabled = currentSlideIndex === 0;
    nextBtn.disabled = currentSlideIndex === totalSlides - 1;
}

// Keyboard navigation
function setupKeyboardNavigation() {
    document.addEventListener('keydown', function(e) {
        switch(e.key) {
            case 'ArrowRight':
            case 'Space':
                e.preventDefault();
                nextSlide();
                break;
            case 'ArrowLeft':
                e.preventDefault();
                previousSlide();
                break;
            case 'Home':
                e.preventDefault();
                showSlide(0);
                break;
            case 'End':
                e.preventDefault();
                showSlide(totalSlides - 1);
                break;
            case 'f':
            case 'F11':
                e.preventDefault();
                toggleFullscreen();
                break;
            case 'Escape':
                if (isFullscreen) {
                    toggleFullscreen();
                }
                break;
        }
    });
}

// Touch navigation
function setupTouchNavigation() {
    let startX = null;
    
    document.addEventListener('touchstart', function(e) {
        startX = e.touches[0].clientX;
    });
    
    document.addEventListener('touchmove', function(e) {
        if (!startX) return;
        e.preventDefault();
    });
    
    document.addEventListener('touchend', function(e) {
        if (!startX) return;
        
        const endX = e.changedTouches[0].clientX;
        const diff = startX - endX;
        
        if (Math.abs(diff) > 50) {
            if (diff > 0) {
                nextSlide(); // Swipe left - next slide
            } else {
                previousSlide(); // Swipe right - previous slide
            }
        }
        
        startX = null;
    });
}

// Auto-progress for demo sections
function setupAutoProgress() {
    // This can be used for automated demos
}

// === SLIDE-SPECIFIC INTERACTIONS ===

// Slide 2: Problem Statistics Animation
function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = 0;
    const duration = 2000;
    const startTime = performance.now();
    
    function updateNumber(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const currentValue = startValue + (targetValue - startValue) * easeOutCubic(progress);
        
        if (elementId.includes('percent')) {
            element.textContent = Math.round(currentValue) + '%';
        } else {
            element.textContent = currentValue % 1 === 0 ? currentValue : currentValue.toFixed(1);
        }
        
        if (progress < 1) {
            requestAnimationFrame(updateNumber);
        }
    }
    
    requestAnimationFrame(updateNumber);
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function highlightPain(element) {
    element.classList.add('animate-bounceIn');
    setTimeout(() => {
        element.classList.remove('animate-bounceIn');
    }, 800);
}

// Slide 3: Solution Features
function expandFeature(element) {
    const allFeatures = document.querySelectorAll('.solution-feature');
    allFeatures.forEach(feature => {
        const details = feature.querySelector('.feature-details');
        if (details) details.style.display = 'none';
        feature.style.transform = '';
    });
    
    const details = element.querySelector('.feature-details');
    if (details) {
        details.style.display = 'block';
        element.style.transform = 'scale(1.05)';
        
        setTimeout(() => {
            element.style.transform = '';
        }, 3000);
    }
}

// Slide 4: Feature Demos
function showFeatureDemo(featureType) {
    const demoContent = {
        ai: 'AI analyzes email content, sender importance, and organizational context to provide intelligent prioritization.',
        dashboard: 'Interactive charts and filters help you understand communication patterns and focus on what matters.',
        history: 'Complete session history with one-click restoration of previous analysis results.',
        integration: 'Native VS Code integration with sidebar, dashboard, and seamless workflow integration.'
    };
    
    // Create modal or popup to show demo
    showModal('Feature Demo', demoContent[featureType]);
}

// Slide 5: Architecture Components
function showComponentDetails(component) {
    const details = {
        orchestrator: 'Manages the complete email analysis workflow through 8 coordinated steps.',
        services: 'Core services: Settings, Outlook API, LLM integration, and History management.',
        providers: 'UI providers for sidebar, dashboard, settings, and launch options.',
        templates: 'AI prompt templates and content generation for analysis requests.'
    };
    
    showTooltip(event.target, details[component]);
}

function showIntegrationDetails(integration) {
    const details = {
        graph: 'Microsoft Graph API provides secure, read-only access to Outlook email data.',
        copilot: 'GitHub Copilot powers AI analysis and intelligent email insights generation.',
        vscode: 'VS Code extension API enables native sidebar, dashboard, and editor integration.',
        storage: 'Local storage provides history persistence and settings without cloud dependency.'
    };
    
    showTooltip(event.target, details[integration]);
}

// Slide 6: Demo Workflow
function runDemoStep(stepNumber) {
    const steps = document.querySelectorAll('.workflow-step');
    steps.forEach(step => step.classList.remove('active'));
    
    const currentStep = document.getElementById(`step-${stepNumber}`);
    currentStep.classList.add('active');
    
    // Animate step-specific demo
    switch(stepNumber) {
        case 1:
            animateSetupDemo();
            break;
        case 2:
            animateAnalysisDemo();
            break;
        case 3:
            animateInsightsDemo();
            break;
    }
}

function animateSetupDemo() {
    const activityItem = document.querySelector('.activity-item');
    activityItem.style.animation = 'pulse 1s infinite';
    
    setTimeout(() => {
        activityItem.style.animation = '';
    }, 3000);
}

function animateAnalysisDemo() {
    const progressFill = document.querySelector('.progress-fill');
    const progressSteps = document.querySelector('.progress-steps .step-label');
    
    const steps = [
        'Getting user profile...',
        'Listing mail folders...',
        'Retrieving emails...',
        'Analyzing content...',
        'Generating insights...',
        'Complete!'
    ];
    
    let currentStep = 0;
    progressFill.style.width = '0%';
    
    const interval = setInterval(() => {
        progressFill.style.width = ((currentStep + 1) / steps.length * 100) + '%';
        progressSteps.textContent = steps[currentStep];
        currentStep++;
        
        if (currentStep >= steps.length) {
            clearInterval(interval);
        }
    }, 600);
}

function animateInsightsDemo() {
    const emailItems = document.querySelectorAll('.email-item');
    emailItems.forEach((item, index) => {
        setTimeout(() => {
            item.style.animation = 'slideInRight 0.5s ease-out';
        }, index * 200);
    });
}

function runFullDemo() {
    runDemoStep(1);
    setTimeout(() => runDemoStep(2), 3000);
    setTimeout(() => runDemoStep(3), 8000);
}

function resetDemo() {
    const steps = document.querySelectorAll('.workflow-step');
    steps.forEach(step => step.classList.remove('active'));
    
    const progressFill = document.querySelector('.progress-fill');
    progressFill.style.width = '0%';
    
    const emailItems = document.querySelectorAll('.email-item');
    emailItems.forEach(item => {
        item.style.animation = '';
    });
}

// Slide 7: Benefits
function showBenefitDetail(element) {
    const allBenefits = document.querySelectorAll('.benefit-item');
    allBenefits.forEach(item => item.classList.remove('active'));
    
    element.classList.add('active');
    
    setTimeout(() => {
        element.classList.remove('active');
    }, 3000);
}

function calculateROI() {
    const teamSize = parseInt(document.getElementById('team-size').value) || 0;
    const hoursSaved = parseFloat(document.getElementById('hours-saved').value) || 0;
    
    const monthlyHours = teamSize * hoursSaved * 22; // 22 working days
    const fullDays = Math.round(monthlyHours / 8);
    
    document.getElementById('monthly-hours').textContent = monthlyHours;
    document.getElementById('full-days').textContent = fullDays;
}

// Slide 8: Getting Started
function toggleCheck(element) {
    element.classList.toggle('checked');
}

function expandTimeline(element) {
    const allItems = document.querySelectorAll('.timeline-item');
    allItems.forEach(item => item.classList.remove('expanded'));
    
    element.classList.add('expanded');
}

function showPhaseDetails(element, phase) {
    const details = {
        pilot: 'Select 2-3 enthusiastic team members to test the extension and provide initial feedback.',
        feedback: 'Collect usage data, pain points, and feature requests from pilot users.',
        rollout: 'Deploy to the entire team with training sessions and documentation.',
        optimize: 'Continuously refine workflows and customize for team-specific needs.'
    };
    
    showTooltip(element, details[phase]);
}

// Slide 9: Success Metrics
function animateMetric(element) {
    element.style.transform = 'scale(1.1)';
    element.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.3)';
    
    setTimeout(() => {
        element.style.transform = '';
        element.style.boxShadow = '';
    }, 1000);
}

function initializeCharts() {
    // Initialize benefit radar chart
    const ctx = document.getElementById('benefitChart');
    if (ctx) {
        new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Reduced Stress', 'Better Focus', 'Improved Communication', 'Team Alignment'],
                datasets: [{
                    label: 'Impact Level',
                    data: [85, 90, 75, 80],
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgba(102, 126, 234, 1)',
                    pointRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            stepSize: 20
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
}

// Slide 10: Roadmap
function showRoadmapDetails(period) {
    const details = {
        q1: 'All core features completed including AI analysis, history management, and interactive dashboard.',
        q2: 'Focus on user experience improvements with OAuth integration and AI-powered reply suggestions.',
        q34: 'Advanced features for team collaboration and multi-platform support.'
    };
    
    showModal('Roadmap Details', details[period]);
}

function vote(feature) {
    const voteCount = document.getElementById(`vote-${feature}`);
    const currentVotes = parseInt(voteCount.textContent);
    voteCount.textContent = currentVotes + 1;
    
    // Animate the vote
    voteCount.parentElement.style.transform = 'scale(1.1)';
    setTimeout(() => {
        voteCount.parentElement.style.transform = '';
    }, 200);
}

// Slide 11: Team Collaboration
function showContribDetails(element, area) {
    const details = {
        frontend: 'Help enhance dashboard visualizations, charts, and interactive UI components.',
        backend: 'Develop new analysis algorithms, API integrations, and data processing.',
        ux: 'Improve user experience, design workflows, and create intuitive interfaces.',
        testing: 'Build comprehensive test suites, automated testing, and quality assurance.'
    };
    
    showTooltip(element, details[area]);
}

function joinActivity(activity) {
    const activities = {
        beta: 'Thanks for joining the beta program! You\'ll receive early access to new features.',
        usecase: 'Great! We\'d love to hear about your team\'s specific email management workflows.',
        docs: 'Awesome! Documentation contributions are always welcome and highly valued.',
        training: 'Excellent! Team training sessions help with adoption and best practices.'
    };
    
    showModal('Activity Joined', activities[activity]);
}

// Slide 12: Call to Action
function highlightStep(element) {
    element.style.transform = 'translateY(-15px) scale(1.05)';
    element.style.boxShadow = '0 15px 35px rgba(102, 126, 234, 0.3)';
    
    setTimeout(() => {
        element.style.transform = '';
        element.style.boxShadow = '';
    }, 2000);
}

function expandQuestion(element) {
    const allQuestions = document.querySelectorAll('.question-item');
    allQuestions.forEach(item => item.classList.remove('expanded'));
    
    element.classList.add('expanded');
    
    const textarea = element.querySelector('textarea');
    if (textarea) {
        setTimeout(() => textarea.focus(), 300);
    }
}

function submitCommitments() {
    const commitments = [];
    const checkboxes = document.querySelectorAll('.commitment-option input:checked');
    
    checkboxes.forEach(checkbox => {
        const label = checkbox.parentElement.textContent.trim();
        commitments.push(label);
    });
    
    if (commitments.length > 0) {
        showModal('Commitments Submitted', 
            'Thank you for your commitment! We\'ll follow up with next steps:\n\n' + 
            commitments.map(c => '• ' + c).join('\n')
        );
    } else {
        showModal('No Commitments', 'No problem! Feel free to explore and provide feedback when ready.');
    }
}

// Slide 13: Contact & Resources
function openResource(resource) {
    const urls = {
        github: '#', // Replace with actual GitHub URL
        docs: '#',   // Replace with actual docs URL
        slack: '#'   // Replace with actual Slack URL
    };
    
    // In a real presentation, these would be actual URLs
    showModal('Resource', `Opening ${resource} resource...`);
}

function startGettingStarted() {
    showModal('Getting Started', 
        'Ready to begin! Here\'s what happens next:\n\n' +
        '1. Clone the repository\n' +
        '2. Follow setup instructions\n' +
        '3. Configure your access token\n' +
        '4. Run your first analysis\n\n' +
        'Let\'s transform your email experience!'
    );
}

// === UTILITY FUNCTIONS ===

function showModal(title, content) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('presentationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'presentationModal';
        modal.innerHTML = `
            <div class="modal-overlay" onclick="closeModal()">
                <div class="modal-content" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3 id="modalTitle"></h3>
                        <button class="modal-close" onclick="closeModal()">&times;</button>
                    </div>
                    <div class="modal-body" id="modalBody"></div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Add modal styles
        const style = document.createElement('style');
        style.textContent = `
            #presentationModal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 1000;
                display: none;
            }
            
            .modal-overlay {
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            
            .modal-content {
                background: white;
                border-radius: 15px;
                max-width: 500px;
                width: 100%;
                max-height: 80vh;
                overflow-y: auto;
                animation: bounceIn 0.5s ease-out;
            }
            
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px 25px;
                border-bottom: 1px solid #eee;
            }
            
            .modal-header h3 {
                margin: 0;
                color: #2c3e50;
            }
            
            .modal-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #999;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .modal-close:hover {
                background: #f0f0f0;
                color: #333;
            }
            
            .modal-body {
                padding: 25px;
                white-space: pre-line;
                line-height: 1.6;
                color: #333;
            }
        `;
        document.head.appendChild(style);
    }
    
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').textContent = content;
    modal.style.display = 'block';
}

function closeModal() {
    const modal = document.getElementById('presentationModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function showTooltip(element, content) {
    // Simple tooltip implementation
    let tooltip = document.getElementById('tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'tooltip';
        tooltip.style.cssText = `
            position: absolute;
            background: #2c3e50;
            color: white;
            padding: 10px 15px;
            border-radius: 8px;
            font-size: 14px;
            max-width: 300px;
            z-index: 1000;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        document.body.appendChild(tooltip);
    }
    
    tooltip.textContent = content;
    tooltip.style.opacity = '1';
    
    const rect = element.getBoundingClientRect();
    tooltip.style.left = rect.left + 'px';
    tooltip.style.top = (rect.bottom + 10) + 'px';
    
    setTimeout(() => {
        tooltip.style.opacity = '0';
    }, 3000);
}

function triggerSlideAnimations(slide) {
    const animatedElements = slide.querySelectorAll('[class*="animate-"]');
    animatedElements.forEach((element, index) => {
        setTimeout(() => {
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

function initializeSlideSpecificFeatures(slideIndex) {
    // Initialize features specific to each slide
    switch(slideIndex) {
        case 1: // Problem slide
            setTimeout(() => {
                if (currentSlideIndex === 1) { // Still on this slide
                    animateNumber('emails-per-day', 126);
                    setTimeout(() => animateNumber('hours-per-day', 2.6), 500);
                    setTimeout(() => animateNumber('workday-percent', 28), 1000);
                }
            }, 500);
            break;
        case 8: // Success metrics slide
            calculateROI(); // Initialize ROI calculator
            break;
    }
}

function initializeAnimations() {
    // Set up intersection observer for animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-fadeInUp');
            }
        });
    });
    
    document.querySelectorAll('.slide > *').forEach(element => {
        observer.observe(element);
    });
}

// === FLOATING MENU ===
function toggleMenu() {
    const menu = document.getElementById('floatingMenu');
    menu.classList.toggle('active');
}

function toggleFullscreen() {
    if (!isFullscreen) {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
            document.documentElement.webkitRequestFullscreen();
        }
        isFullscreen = true;
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
        isFullscreen = false;
    }
}

function resetPresentation() {
    showSlide(0);
    closeModal();
    
    // Reset all interactive elements
    document.querySelectorAll('.active').forEach(element => {
        if (!element.classList.contains('slide')) {
            element.classList.remove('active');
        }
    });
    
    // Reset demo
    resetDemo();
}

function sharePresentation() {
    if (navigator.share) {
        navigator.share({
            title: 'Outlook Mail Insight - Team Presentation',
            text: 'Check out this interactive presentation about our email management solution',
            url: window.location.href
        });
    } else {
        // Fallback - copy URL to clipboard
        navigator.clipboard.writeText(window.location.href).then(() => {
            showModal('Link Copied', 'Presentation URL has been copied to your clipboard!');
        });
    }
}

function printSlides() {
    window.print();
}

// Close modal on Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
});

// Handle fullscreen changes
document.addEventListener('fullscreenchange', function() {
    isFullscreen = !!document.fullscreenElement;
});

document.addEventListener('webkitfullscreenchange', function() {
    isFullscreen = !!document.webkitFullscreenElement;
});