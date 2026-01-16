// Enhanced Three.js Scene with Backend Integration
let scene, camera, renderer, particles = [];
let projectPlanets = [];
let snowSystem = null;
let snowParticles = [];
let mouseX = 0, mouseY = 0;
let scrollY = 0;
let isMobile = window.innerWidth <= 768;

// Backend API Configuration
const BASE_URL = 'http://localhost:5000'
const API_BASE_URL = `${BASE_URL}/api`;

// Data fetched from backend
let projectsData = [];
let skillsData = [];
let categoriesData = [];

// Maintenance mode state
let isMaintenanceMode = false;
let maintenanceMessage = '';

// Check maintenance mode
async function checkMaintenanceMode() {
    console.log(`${API_BASE_URL}/maintenance-status`);
    try {
        const response = await fetch(`${API_BASE_URL}/maintenance-status`);
        const data = await response.json();
        isMaintenanceMode = data.maintenance_mode === 'true';
        maintenanceMessage = data.maintenance_message || 'We are currently undergoing maintenance. Please check back soon.';

        if (isMaintenanceMode) {
            showMaintenancePage();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error checking maintenance mode:', error);
        return false;
    }
}

// Show maintenance page
function showMaintenancePage() {
    const maintenanceHTML = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Maintenance Mode - HERDIANSAH Portfolio</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }

                body {
                    font-family: 'Arial', sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }

                .maintenance-container {
                    text-align: center;
                    max-width: 600px;
                    padding: 40px;
                    background: rgba(0, 0, 0, 0.3);
                    border-radius: 20px;
                    backdrop-filter: blur(10px);
                    box-shadow: 0 25px 45px rgba(0, 0, 0, 0.2);
                    animation: fadeIn 1s ease-in;
                }

                .maintenance-icon {
                    font-size: 80px;
                    margin-bottom: 20px;
                    animation: pulse 2s infinite;
                }

                .maintenance-title {
                    font-size: 2.5em;
                    margin-bottom: 20px;
                    font-weight: 300;
                }

                .maintenance-message {
                    font-size: 1.2em;
                    line-height: 1.6;
                    margin-bottom: 30px;
                    opacity: 0.9;
                }

                .maintenance-info {
                    font-size: 0.9em;
                    opacity: 0.7;
                }

                .admin-link {
                    display: inline-block;
                    margin-top: 20px;
                    padding: 12px 24px;
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 255, 255, 0.3);
                    border-radius: 8px;
                    color: white;
                    text-decoration: none;
                    transition: all 0.3s ease;
                }

                .admin-link:hover {
                    background: rgba(255, 255, 255, 0.2);
                    border-color: rgba(255, 255, 255, 0.5);
                }

                @keyframes pulse {
                    0%, 100% { opacity: 1; transform: scale(1); }
                    50% { opacity: 0.5; transform: scale(1.1); }
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .particles {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    z-index: -1;
                }

                .particle {
                    position: absolute;
                    background: rgba(255, 255, 255, 0.5);
                    border-radius: 50%;
                    animation: float 6s infinite ease-in-out;
                }

                @keyframes float {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-20px) rotate(180deg); }
                }
            </style>
        </head>
        <body>
            <div class="particles" id="particles"></div>
            <div class="maintenance-container">
                <div class="maintenance-icon">🔧</div>
                <h1 class="maintenance-title">Under Maintenance</h1>
                <p class="maintenance-message">${maintenanceMessage}</p>
                <p class="maintenance-info">We'll be back online shortly. Thank you for your patience!</p>
            </div>

            <script>
                // Create floating particles
                function createParticles() {
                    const container = document.getElementById('particles');
                    for (let i = 0; i < 50; i++) {
                        const particle = document.createElement('div');
                        particle.className = 'particle';
                        particle.style.width = Math.random() * 4 + 'px';
                        particle.style.height = particle.style.width;
                        particle.style.left = Math.random() * 100 + '%';
                        particle.style.top = Math.random() * 100 + '%';
                        particle.style.animationDelay = Math.random() * 6 + 's';
                        particle.style.animationDuration = (Math.random() * 3 + 3) + 's';
                        container.appendChild(particle);
                    }
                }

                createParticles();

                // Check maintenance mode every 30 seconds
                setInterval(async () => {
                    try {
                        const response = await fetch('/api/maintenance-status');
                        const data = await response.json();
                        if (data.maintenance_mode !== 'true') {
                            window.location.reload();
                        }
                    } catch (error) {
                        console.error('Error checking maintenance status:', error);
                    }
                }, 30000);
            </script>
        </body>
        </html>
    `;

    // Replace the entire page content with maintenance page
    document.open();
    document.write(maintenanceHTML);
    document.close();
}

// Snow Effect - Only visible between Dec 23, 2025 and Jan 31, 2026
const SNOW_START_DATE = new Date('2025-12-23T00:00:00');
const SNOW_END_DATE = new Date('2026-01-31T23:59:59');

function isSnowSeason() {
    const now = new Date();
    return now >= SNOW_START_DATE && now <= SNOW_END_DATE;
}

// Create snow particle system
function createSnowEffect() {
    if (!isSnowSeason()) {
        console.log('❄️ Snow season: Not active (Dec 23, 2025 - Jan 31, 2026)');
        return;
    }

    console.log('❄️ Snow season: Creating snow effect!');

    const snowCount = isMobile ? 200 : 500;
    const snowGeometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];

    // Create snowflakes across the entire screen area
    for (let i = 0; i < snowCount; i++) {
        // Random position in a wide area
        positions.push(
            (Math.random() - 0.5) * 30,  // x: wider spread
            Math.random() * 20 + 10,       // y: start from top
            (Math.random() - 0.5) * 20    // z: depth
        );

        // Falling velocity (y is negative for falling down)
        velocities.push({
            x: (Math.random() - 0.5) * 0.02,  // Slight horizontal drift
            y: -(Math.random() * 0.05 + 0.02),  // Falling speed
            z: (Math.random() - 0.5) * 0.01   // Slight depth drift
        });
    }

    snowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

    // Snowflake material - white, semi-transparent
    const snowMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: isMobile ? 0.08 : 0.12,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
    });

    snowSystem = new THREE.Points(snowGeometry, snowMaterial);
    snowParticles = velocities;
    scene.add(snowSystem);
}

// Animate snow falling
function animateSnow() {
    if (!snowSystem || !isSnowSeason()) {
        // Remove snow if season ended
        if (snowSystem) {
            scene.remove(snowSystem);
            snowSystem = null;
            snowParticles = [];
        }
        return;
    }

    const positions = snowSystem.geometry.attributes.position.array;

    for (let i = 0; i < snowParticles.length; i++) {
        const i3 = i * 3;

        // Update position based on velocity
        positions[i3] += snowParticles[i].x;     // x
        positions[i3 + 1] += snowParticles[i].y; // y (falling)
        positions[i3 + 2] += snowParticles[i].z; // z

        // Reset snowflake to top when it falls below screen
        if (positions[i3 + 1] < -10) {
            positions[i3] = (Math.random() - 0.5) * 30;
            positions[i3 + 1] = Math.random() * 5 + 15;
            positions[i3 + 2] = (Math.random() - 0.5) * 20;
        }
    }

    snowSystem.geometry.attributes.position.needsUpdate = true;

    // Add gentle swaying motion
    snowSystem.rotation.y += 0.0002;
}

// Fetch data from backend APIs
async function fetchProjects() {
    console.log(`${API_BASE_URL}/projects?limit=10&featured=true`);
  try {
    const response = await fetch(`${API_BASE_URL}/projects?limit=10&featured=true`);
    const data = await response.json();
    return data.projects || [];
  } catch (error) {
    console.error('Error fetching projects:', error);
    return await getFallbackProjects();
  }
}

async function fetchSkills() {
    console.log(`${API_BASE_URL}/skills`);
  try {
    const response = await fetch(`${API_BASE_URL}/skills`);
    const data = await response.json();

    // If API returns empty skills, use fallback data
    if (!data.skills || data.skills.length === 0) {
      console.log('📋 No skills in database, using fallback data');
      return await getFallbackSkills();
    }

    return data.skills;
  } catch (error) {
    console.error('Error fetching skills:', error);
    return await getFallbackSkills();
  }
}

async function fetchCategories() {
    console.log(`${API_BASE_URL}/projects/categories`);
  try {
    const response = await fetch(`${API_BASE_URL}/projects/categories`);
    const data = await response.json();
    return data.categories || [];
  } catch (error) {
    console.error('Error fetching categories:', error);
    return await getFallbackCategories();
  }
}

// Fallback data loaded from external JSON file
let fallbackDataCache = null;

async function loadFallbackData() {
  if (fallbackDataCache) {
    return fallbackDataCache;
  }

  try {
    const response = await fetch('/public/fallback-data.json');
    if (!response.ok) {
      throw new Error('Failed to load fallback data');
    }
    fallbackDataCache = await response.json();
    console.log('✅ Fallback data loaded from JSON file');
    return fallbackDataCache;
  } catch (error) {
    console.error('❌ Error loading fallback data:', error);
    // Return minimal fallback data if JSON file is unavailable
    fallbackDataCache = {
      projects: [
        {
          id: 1,
          title: "Portfolio Website",
          slug: "portfolio-website",
          description: "A responsive portfolio website showcasing projects and skills.",
          technologies: ["HTML", "CSS", "JavaScript"],
          github_url: "https://github.com/herdiansah/portfolio",
          live_url: "https://herdiansah.com",
          featured_image: "https://via.placeholder.com/800x600/00ffff/000000?text=Portfolio+Website"
        }
      ],
      skills: [
        {
          id: 1,
          name: "JavaScript",
          icon: "javascript",
          proficiency_level: 5,
          category: "programming"
        }
      ],
      categories: [
        {
          id: 1,
          name: "Web Development",
          slug: "web-development",
          description: "Web development projects",
          color: "#00ffff"
        }
      ]
    };
    return fallbackDataCache;
  }
}

async function getFallbackProjects() {
  const data = await loadFallbackData();
  return data.projects || [];
}

async function getFallbackSkills() {
  const data = await loadFallbackData();
  return data.skills || [];
}

async function getFallbackCategories() {
  const data = await loadFallbackData();
  return data.categories || [];
}

// Track project view analytics
async function trackProjectView(projectId) {
    console.log(`${API_BASE_URL}/projects/${projectId}/view`);
  try {
    await fetch(`${API_BASE_URL}/projects/${projectId}/view`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error tracking project view:', error);
  }
}

// Submit contact form
async function submitContactForm(formData) {
    console.log(`${API_BASE_URL}/contact`);
  try {
    const response = await fetch(`${API_BASE_URL}/contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error submitting contact form:', error);
    return { success: false, message: 'Failed to send message' };
  }
}

// Initialize Three.js Scene
function initThreeJS() {
    // Scene setup
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0a0a, 1, 1000);

    // Camera setup
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    // Renderer setup
    renderer = new THREE.WebGLRenderer({
        canvas: document.getElementById('threejs-canvas'),
        antialias: true,
        alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x00ffff, 1, 100);
    pointLight1.position.set(10, 10, 10);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 1, 100);
    pointLight2.position.set(-10, -10, 10);
    scene.add(pointLight2);

    // Create particle system
    createParticleSystem();

    // Create project planets
    createProjectPlanets();

    // Create snow effect (only active during snow season)
    createSnowEffect();

    // Start animation
    animate();
}

// Create particle system
function createParticleSystem() {
    const particleCount = isMobile ? 500 : 1500;
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];
    const sizes = [];

    for (let i = 0; i < particleCount; i++) {
        positions.push(
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 20
        );

        const color = new THREE.Color();
        color.setHSL(Math.random() * 0.2 + 0.5, 0.7, 0.5);
        colors.push(color.r, color.g, color.b);

        sizes.push(Math.random() * 3 + 1);
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
        size: 0.05,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.8
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
    particles.push(particleSystem);
}

// Create project planets
function createProjectPlanets() {
    projectsData.forEach((project, index) => {
        const geometry = new THREE.IcosahedronGeometry(0.3 + Math.random() * 0.2, 1);
        const material = new THREE.MeshPhongMaterial({
            color: new THREE.Color().setHSL(index / projectsData.length, 0.7, 0.5),
            emissive: new THREE.Color().setHSL(index / projectsData.length, 0.7, 0.2),
            emissiveIntensity: 0.2,
            shininess: 100
        });

        const planet = new THREE.Mesh(geometry, material);

        // Position planets in a circular arrangement
        const angle = (index / projectsData.length) * Math.PI * 2;
        const radius = 2.5;
        planet.position.x = Math.cos(angle) * radius;
        planet.position.y = Math.sin(angle) * radius;
        planet.position.z = (Math.random() - 0.5) * 2;

        planet.userData = { project, index, clickCount: 0 };
        projectPlanets.push(planet);
        scene.add(planet);
    });
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);

    // Rotate particles
    particles.forEach(particleSystem => {
        particleSystem.rotation.x += 0.0005;
        particleSystem.rotation.y += 0.001;
    });

    // Animate snow effect
    animateSnow();

    // Rotate project planets
    projectPlanets.forEach((planet, index) => {
        planet.rotation.x += 0.01;
        planet.rotation.y += 0.01;

        // Floating animation
        const time = Date.now() * 0.001;
        planet.position.y += Math.sin(time + index) * 0.002;

        // Mouse interaction
        const dx = mouseX - planet.position.x;
        const dy = mouseY - planet.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 2) {
            planet.scale.setScalar(1.2);
        } else {
            planet.scale.setScalar(1.0);
        }
    });

    // Camera parallax based on scroll
    camera.position.y = scrollY * 0.001;
    camera.position.x = mouseX * 0.1;

    renderer.render(scene, camera);
}

// Handle window resize
function onWindowResize() {
    isMobile = window.innerWidth <= 768;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Mouse movement handler
function onMouseMove(event) {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
}

// Scroll handler
function onScroll() {
    scrollY = window.pageYOffset;

    // Update camera position based on scroll
    camera.position.z = 5 + scrollY * 0.001;
}

// Handle planet clicks
function onPlanetClick(event) {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(mouseX, mouseY);

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(projectPlanets);

    if (intersects.length > 0) {
        const clickedPlanet = intersects[0].object;
        const project = clickedPlanet.userData.project;

        // Track analytics
        trackProjectView(project.id);

        // Easter egg: Supernova effect on triple click
        clickedPlanet.userData.clickCount++;
        if (clickedPlanet.userData.clickCount === 3) {
            createSupernova(clickedPlanet.position);
            clickedPlanet.userData.clickCount = 0;
        }

        showProjectModal(project);
    }
}

// Create supernova effect
function createSupernova(position) {
    const particleCount = 100;
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
        positions.push(position.x, position.y, position.z);
        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2
        );
        velocities.push(velocity);
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.1,
        blending: THREE.AdditiveBlending,
        transparent: true
    });

    const supernova = new THREE.Points(geometry, material);
    scene.add(supernova);

    // Animate supernova expansion
    let scale = 0.1;
    const expandAnimation = setInterval(() => {
        scale += 0.1;
        supernova.scale.setScalar(scale);
        supernova.material.opacity -= 0.02;

        if (supernova.material.opacity <= 0) {
            clearInterval(expandAnimation);
            scene.remove(supernova);
        }
    }, 16);
}

// Show project modal
function showProjectModal(project) {
    const modal = document.getElementById('project-modal');
    document.getElementById('modal-title').textContent = project.title;

    // Use long_description if available, otherwise fall back to description
    const description = project.long_description || project.description;
    document.getElementById('modal-description').textContent = description;

    const techContainer = document.getElementById('modal-tech');
    techContainer.innerHTML = (project.technologies || []).map(tech =>
        `<span class="tech-tag">${tech}</span>`
    ).join('');

    const liveLink = document.getElementById('modal-live');
    const githubLink = document.getElementById('modal-github');

    liveLink.href = project.live_url || '#';
    liveLink.style.display = project.live_url ? 'inline-block' : 'none';

    githubLink.href = project.github_url || '#';
    githubLink.style.display = project.github_url ? 'inline-block' : 'none';

    // Initialize image slider
    initializeImageSlider(project.images || []);

    modal.classList.add('show');
}

// Close modal
function closeModal() {
    document.getElementById('project-modal').classList.remove('show');

    // Cleanup slider if cleanup function exists
    if (typeof modalSliderCleanup === 'function') {
        modalSliderCleanup();
        modalSliderCleanup = null;
    }
}

// Global slider variables
let currentSlide = 0;
let sliderImages = [];
let modalSliderCleanup = null;

// Global slider functions
function goToSlide(slideIndex) {
    const slidesContainer = document.getElementById('slides-container');
    const slides = document.querySelectorAll('.slide');
    const indicators = document.querySelectorAll('.indicator');

    // Validate slide index
    if (slideIndex < 0 || slideIndex >= sliderImages.length) {
        return;
    }

    // Remove active class from all indicators
    indicators.forEach(indicator => indicator.classList.remove('active'));

    // Add active class to current indicator
    if (indicators[slideIndex]) {
        indicators[slideIndex].classList.add('active');
    }

    // Move slides container using transform
    const translateX = -slideIndex * 100;
    slidesContainer.style.transform = `translateX(${translateX}%)`;

    currentSlide = slideIndex;
}

function nextSlide() {
    const nextIndex = (currentSlide + 1) % sliderImages.length;
    goToSlide(nextIndex);
}

function prevSlide() {
    const prevIndex = (currentSlide - 1 + sliderImages.length) % sliderImages.length;
    goToSlide(prevIndex);
}

// Initialize image slider
function initializeImageSlider(images) {
    const slidesContainer = document.getElementById('slides-container');
    const indicatorsContainer = document.getElementById('slider-indicators');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');

    // Reset global state
    currentSlide = 0;
    sliderImages = images;

    // Clear existing slides and indicators
    slidesContainer.innerHTML = '';
    indicatorsContainer.innerHTML = '';

    if (images.length === 0) {
        // Hide slider if no images
        document.getElementById('modal-image-slider').style.display = 'none';
        return;
    }

    // Show slider
    document.getElementById('modal-image-slider').style.display = 'block';

    currentSlide = 0;

    // Create slides
    images.forEach((image, index) => {
        const slide = document.createElement('div');
        slide.className = 'slide';
        if (index === 0) slide.classList.add('active');

        slide.innerHTML = `
            <img src="${image.image_url}" alt="${image.alt_text || 'Project image'}" />
            ${image.alt_text ? `<div class="slide-caption">${image.alt_text}</div>` : ''}
        `;

        slidesContainer.appendChild(slide);

        // Create indicator
        const indicator = document.createElement('button');
        indicator.className = 'indicator';
        if (index === 0) indicator.classList.add('active');
        indicator.setAttribute('data-slide', index);
        indicator.addEventListener('click', () => goToSlide(index));

        indicatorsContainer.appendChild(indicator);
    });

    // Define event handler functions to be able to remove them later
    const handlePrevClick = (e) => {
        e.preventDefault();
        prevSlide();
    };

    const handleNextClick = (e) => {
        e.preventDefault();
        nextSlide();
    };

    // Remove existing event listeners before adding new ones
    if (prevBtn) {
        prevBtn.removeEventListener('click', handlePrevClick);
        prevBtn.addEventListener('click', handlePrevClick);
    }

    if (nextBtn) {
        nextBtn.removeEventListener('click', handleNextClick);
        nextBtn.addEventListener('click', handleNextClick);
    }

    // Auto-play (optional)
    let autoPlayInterval;
    function startAutoPlay() {
        autoPlayInterval = setInterval(nextSlide, 4000); // Change slide every 4 seconds
    }

    function stopAutoPlay() {
        if (autoPlayInterval) {
            clearInterval(autoPlayInterval);
            autoPlayInterval = null;
        }
    }

    // Start auto-play if more than 1 image
    if (images.length > 1) {
        startAutoPlay();

        // Pause auto-play on hover
        const sliderContainer = document.querySelector('.slider-container');
        sliderContainer.addEventListener('mouseenter', stopAutoPlay);
        sliderContainer.addEventListener('mouseleave', startAutoPlay);
    }

    // Keyboard navigation
    function handleKeyDown(e) {
        if (e.key === 'ArrowLeft') prevSlide();
        if (e.key === 'ArrowRight') nextSlide();
        if (e.key === 'Escape') closeModal();
    }

    // Store cleanup function
    modalSliderCleanup = () => {
        stopAutoPlay();
        document.removeEventListener('keydown', handleKeyDown);

        // Remove button event listeners
        if (prevBtn) {
            prevBtn.removeEventListener('click', handlePrevClick);
        }
        if (nextBtn) {
            nextBtn.removeEventListener('click', handleNextClick);
        }

        // Remove hover event listeners
        const sliderContainer = document.querySelector('.slider-container');
        if (sliderContainer) {
            sliderContainer.removeEventListener('mouseenter', stopAutoPlay);
            sliderContainer.removeEventListener('mouseleave', startAutoPlay);
        }
    };

    document.addEventListener('keydown', handleKeyDown);
}

// Smooth scrolling
function smoothScroll(target) {
    document.querySelector(target).scrollIntoView({
        behavior: 'smooth'
    });

    // Close mobile menu if it's open
    const navMenu = document.querySelector('.nav-menu');
    if (navMenu && navMenu.classList.contains('active')) {
        navMenu.classList.remove('active');
    }
}

// Mobile menu toggle
function toggleMobileMenu() {
    const navMenu = document.querySelector('.nav-menu');
    navMenu.classList.toggle('active');
}

// Konami Code Easter Egg
function initKonamiCode() {
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiIndex = 0;

    document.addEventListener('keydown', (e) => {
        if (e.key === konamiCode[konamiIndex]) {
            konamiIndex++;
            if (konamiIndex === konamiCode.length) {
                activateDeveloperMode();
                konamiIndex = 0;
            }
        } else {
            konamiIndex = 0;
        }
    });
}

// Activate developer mode
function activateDeveloperMode() {
    console.log('🎮 Developer Mode Activated!');

    // Add debug controls
    const debugInfo = document.createElement('div');
    debugInfo.id = 'debug-info';
    debugInfo.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: rgba(0, 255, 255, 0.1);
        border: 1px solid #00ffff;
        padding: 15px;
        border-radius: 10px;
        color: #00ffff;
        font-family: monospace;
        z-index: 9999;
    `;

    debugInfo.innerHTML = `
        <h4>🎮 Developer Mode</h4>
        <p>FPS: <span id="fps-counter">60</span></p>
        <p>Particles: ${particles[0] ? particles[0].geometry.attributes.position.count : 0}</p>
        <p>Planets: ${projectPlanets.length}</p>
        <p>Projects Loaded: ${projectsData.length}</p>
        <button onclick="toggleWireframe()" style="margin-top: 10px; padding: 5px 10px; background: #00ffff; color: #000; border: none; border-radius: 5px;">Toggle Wireframe</button>
    `;

    document.body.appendChild(debugInfo);

    // Simple FPS counter
    let fps = 60;
    let lastTime = performance.now();
    function updateFPS() {
        const now = performance.now();
        fps = Math.round(1000 / (now - lastTime));
        lastTime = now;
        const fpsCounter = document.getElementById('fps-counter');
        if (fpsCounter) fpsCounter.textContent = fps;
        requestAnimationFrame(updateFPS);
    }
    updateFPS();
}

// Toggle wireframe mode
function toggleWireframe() {
    projectPlanets.forEach(planet => {
        planet.material.wireframe = !planet.material.wireframe;
    });
}

// Render project cards
function renderProjectCards() {
    const container = document.getElementById('projects-container');
    container.innerHTML = projectsData.map(project => `
        <div class="project-card" data-project-id="${project.id}">
            <h3 class="project-title">${project.title}</h3>
            <p class="project-description">${project.description}</p>
            <div class="project-tech">
                ${(project.technologies || []).map(tech => `<span class="tech-tag">${tech}</span>`).join('')}
            </div>
        </div>
    `).join('');

    // Add click handlers to project cards
    document.querySelectorAll('.project-card').forEach(card => {
        card.addEventListener('click', () => {
            const projectId = parseInt(card.dataset.projectId);
            const project = projectsData.find(p => p.id === projectId);
            if (project) {
                trackProjectView(project.id);
                showProjectModal(project);
            }
        });
    });
}

// Render skills
function renderSkills() {
    const skillsContainer = document.querySelector('.skills-grid');
    if (!skillsContainer) {
        console.error('Skills container (.skills-grid) not found');
        return;
    }

    console.log(`🎯 Rendering ${skillsData.length} skills:`, skillsData);

    if (skillsData.length === 0) {
        skillsContainer.innerHTML = '<!-- No skills available -->';
        console.warn('⚠️ No skills data to render');
        return;
    }

    skillsContainer.innerHTML = skillsData.map(skill => `
        <div class="skill-item">
            <span class="skill-icon">${skill.icon || '🔧'}</span>
            <span>${skill.name}</span>
        </div>
    `).join('');

    console.log('✅ Skills rendered successfully');
}

// Load dynamic content from settings
async function loadContactInfo() {
    try {
        const response = await fetch(`${API_BASE_URL}/settings`);
        if (response.ok) {
            const data = await response.json();
            updateContactLinks(data.settings);
            updateHeroContent(data.settings);
            updateAboutContent(data.settings);
            updateMetaTags(data.settings);
        }
    } catch (error) {
        console.log('Using fallback content:', error.message);
        // Keep static content as fallback
    }
}

// Update hero content from settings
function updateHeroContent(settings) {
    const heroTitle = document.getElementById('heroTitle');
    const heroSubtitle = document.getElementById('heroSubtitle');

    if (heroTitle && settings.hero_title) {
        // Parse HTML content from hero_title, preserving the gradient span
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = settings.hero_title;

        // Check if the title contains a gradient span, if not, wrap "Digital Universe" in gradient
        if (!tempDiv.querySelector('.gradient-text')) {
            const titleText = settings.hero_title;
            const gradientMatch = titleText.match(/digital universe/i);
            if (gradientMatch) {
                const beforeGradient = titleText.substring(0, gradientMatch.index);
                const gradientText = titleText.substring(gradientMatch.index, gradientMatch.index + gradientMatch[0].length);
                const afterGradient = titleText.substring(gradientMatch.index + gradientMatch[0].length);

                heroTitle.innerHTML = `${beforeGradient}<span class="gradient-text">${gradientText}</span>${afterGradient}`;
            } else {
                heroTitle.innerHTML = settings.hero_title;
            }
        } else {
            heroTitle.innerHTML = settings.hero_title;
        }
    }

    if (heroSubtitle && settings.hero_subtitle) {
        heroSubtitle.textContent = settings.hero_subtitle;
    }
}

function updateAboutContent(settings) {
    const aboutText = document.getElementById('aboutText');
    if (aboutText && settings.about_text) {
        aboutText.textContent = settings.about_text;
    }
}

function updateMetaTags(settings) {
    const siteTitle = document.getElementById('siteTitle');
    const siteDescription = document.getElementById('siteDescription');

    if (siteTitle && settings.site_title) {
        siteTitle.textContent = settings.site_title;
        document.title = settings.site_title; // Update browser tab title as well
    }

    if (siteDescription && settings.site_description) {
        siteDescription.setAttribute('content', settings.site_description);
    }
}

function updateContactLinks(settings) {
    const contactLinks = document.getElementById('contactLinks');
    if (!contactLinks || !settings) return;

    let linksHTML = '';

    // Email link
    if (settings.contact_email) {
        linksHTML += `
            <a href="mailto:${settings.contact_email}" class="contact-link">
                <span class="contact-icon">✉️</span>
                ${settings.contact_email}
            </a>
        `;
    }

    // GitHub link
    if (settings.github_url) {
        linksHTML += `
            <a href="${settings.github_url}" target="_blank" class="contact-link">
                <span class="contact-icon">💻</span>
                GitHub
            </a>
        `;
    }

    // LinkedIn link
    if (settings.linkedin_url) {
        linksHTML += `
            <a href="${settings.linkedin_url}" target="_blank" class="contact-link">
                <span class="contact-icon">💼</span>
                LinkedIn
            </a>
        `;
    }

    // Twitter link
    if (settings.twitter_url) {
        linksHTML += `
            <a href="${settings.twitter_url}" target="_blank" class="contact-link">
                <span class="contact-icon">🐦</span>
                Twitter
            </a>
        `;
    }

    // Phone link
    if (settings.contact_phone) {
        linksHTML += `
            <a href="tel:${settings.contact_phone}" class="contact-link">
                <span class="contact-icon">📞</span>
                ${settings.contact_phone}
            </a>
        `;
    }

    if (linksHTML) {
        contactLinks.innerHTML = linksHTML;
    }
}

// Setup contact form
function setupContactForm() {
    const contactLinks = document.querySelectorAll('.contact-link');
    contactLinks.forEach(link => {
        if (link.getAttribute('href') === 'mailto:contact@herdiansah.com') {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                showContactModal();
            });
        }
    });

    // Setup static contact form in HTML
    setupStaticContactForm();
}

// Setup static contact form handler
function setupStaticContactForm() {
    const staticForm = document.getElementById('contactForm');
    if (staticForm) {
        staticForm.addEventListener('submit', async (e) => {
            console.log('Static contact form submission started');
            e.preventDefault();
            e.stopPropagation();

            const formData = {
                name: document.getElementById('name').value,
                email: document.getElementById('email').value,
                subject: document.getElementById('subject').value,
                message: document.getElementById('message').value
            };

            console.log('Static form data:', formData);

            const submitBtn = staticForm.querySelector('button[type="submit"]');
            const statusDiv = document.getElementById('contactFormStatus');

            // Disable button and show loading state
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
            statusDiv.innerHTML = '<div class="loading-message">📤 Sending your message...</div>';

            try {
                const result = await submitContactForm(formData);
                console.log('Static form submission result:', result);

                if (result.success) {
                    // Show success message
                    statusDiv.innerHTML = '<div class="success-message">✅ Message sent successfully! We\'ll get back to you soon.</div>';
                    staticForm.reset();

                    // Show success notification
                    showSuccessNotification('Message sent successfully! We\'ll get back to you soon.');
                } else {
                    // Show error message
                    statusDiv.innerHTML = `<div class="error-message">❌ ${result.message}</div>`;
                }
            } catch (error) {
                console.error('Error during static form submission:', error);
                statusDiv.innerHTML = '<div class="error-message">❌ Failed to send message. Please try again.</div>';
            } finally {
                // Re-enable button
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send Message';

                // Clear status message after 5 seconds
                setTimeout(() => {
                    statusDiv.innerHTML = '';
                }, 5000);
            }
        });
    }
}

// Show contact modal
function showContactModal() {
    const modalHtml = `
        <div id="contact-modal" class="modal show">
            <div class="modal-content">
                <span class="modal-close" onclick="closeContactModal()">&times;</span>
                <div class="modal-body">
                    <h3>Get in Touch</h3>
                    <form id="contact-form">
                        <div class="form-group">
                            <input type="text" id="contact-name" placeholder="Your Name" required>
                        </div>
                        <div class="form-group">
                            <input type="email" id="contact-email" placeholder="Your Email" required>
                        </div>
                        <div class="form-group">
                            <input type="text" id="contact-subject" placeholder="Subject" required>
                        </div>
                        <div class="form-group">
                            <textarea id="contact-message" placeholder="Your Message" rows="5" required></textarea>
                        </div>
                        <button type="submit" class="cta-button primary">Send Message</button>
                    </form>
                    <div id="contact-form-result"></div>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Handle form submission
    const form = document.getElementById('contact-form');
    form.addEventListener('submit', async (e) => {
        console.log('Contact form submission started');
        e.preventDefault();
        e.stopPropagation(); // Prevent event bubbling

        const formData = {
            name: document.getElementById('contact-name').value,
            email: document.getElementById('contact-email').value,
            subject: document.getElementById('contact-subject').value,
            message: document.getElementById('contact-message').value
        };

        console.log('Form data:', formData);

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';

        try {
            const result = await submitContactForm(formData);
            console.log('Submission result:', result);

            const resultDiv = document.getElementById('contact-form-result');

            if (result.success) {
                resultDiv.innerHTML = '<div class="success-message">✅ Message sent successfully!</div>';
                form.reset();

                // Show success notification and close modal after delay
                setTimeout(() => {
                    console.log('Showing success notification');
                    showSuccessNotification('Message sent successfully! We\'ll get back to you soon.');
                    closeContactModal();
                }, 1500);
            } else {
                resultDiv.innerHTML = `<div class="error-message">❌ ${result.message}</div>`;
            }
        } catch (error) {
            console.error('Error during form submission:', error);
            const resultDiv = document.getElementById('contact-form-result');
            resultDiv.innerHTML = `<div class="error-message">❌ Failed to send message. Please try again.</div>`;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
        }
    });
}

// Close contact modal
function closeContactModal() {
    const modal = document.getElementById('contact-modal');
    if (modal) {
        modal.remove();
    }
}

// Show success notification
function showSuccessNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'success-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <div class="notification-icon">✅</div>
            <div class="notification-message">${message}</div>
        </div>
    `;

    document.body.appendChild(notification);

    // Trigger animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    // Remove notification after 4 seconds
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

// Add CSS for contact form
function addContactFormStyles() {
    const styles = `
        <style>
            .form-group {
                margin-bottom: 1rem;
            }
            .form-group input,
            .form-group textarea {
                width: 100%;
                padding: 0.75rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: rgba(255, 255, 255, 0.05);
                color: #ffffff;
                border-radius: 8px;
                font-family: 'Inter', sans-serif;
            }
            .form-group input:focus,
            .form-group textarea:focus {
                outline: none;
                border-color: #00ffff;
                background: rgba(255, 255, 255, 0.1);
            }
            .success-message,
            .error-message {
                padding: 1rem;
                border-radius: 8px;
                margin-top: 1rem;
            }
            .success-message {
                background: rgba(0, 255, 0, 0.1);
                border: 1px solid rgba(0, 255, 0, 0.3);
                color: #00ff00;
            }
            .error-message {
                background: rgba(255, 0, 0, 0.1);
                border: 1px solid rgba(255, 0, 0, 0.3);
                color: #ff0000;
            }
            .loading-message {
                background: rgba(0, 150, 255, 0.1);
                border: 1px solid rgba(0, 150, 255, 0.3);
                color: #0096ff;
                padding: 12px;
                border-radius: 8px;
                text-align: center;
                font-weight: 500;
                animation: pulse 1.5s infinite;
            }
            .form-status {
                margin-top: 1rem;
                min-height: 20px;
            }

            /* Success notification styles */
            .success-notification {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                background: linear-gradient(135deg, #00ff88, #00cc6a);
                color: #000;
                padding: 16px 24px;
                border-radius: 12px;
                box-shadow: 0 8px 32px rgba(0, 255, 136, 0.3);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.2);
                transform: translateX(400px);
                transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
                max-width: 350px;
                font-weight: 500;
            }

            .success-notification.show {
                transform: translateX(0);
            }

            .success-notification.fade-out {
                opacity: 0;
                transform: translateX(400px) scale(0.8);
            }

            .notification-content {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .notification-icon {
                font-size: 24px;
                animation: bounce 0.6s ease-in-out;
            }

            .notification-message {
                font-size: 14px;
                line-height: 1.4;
            }

            @keyframes bounce {
                0%, 20%, 50%, 80%, 100% {
                    transform: translateY(0);
                }
                40% {
                    transform: translateY(-10px);
                }
                60% {
                    transform: translateY(-5px);
                }
            }
        </style>
    `;
    document.head.insertAdjacentHTML('beforeend', styles);
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    // Check maintenance mode first
    const isMaintenance = await checkMaintenanceMode();
    if (isMaintenance) {
        return; // Stop initialization if maintenance mode is active
    }

    // Add contact form styles
    addContactFormStyles();

    // Load data from backend
    try {
        console.log('🔄 Loading data from backend...');
        projectsData = await fetchProjects();
        skillsData = await fetchSkills();
        categoriesData = await fetchCategories();
        console.log('✅ Data loaded successfully');
    } catch (error) {
        console.error('⚠️ Backend unavailable, using fallback data');
        projectsData = await getFallbackProjects();
        skillsData = await getFallbackSkills();
        categoriesData = await getFallbackCategories();
    }

    // Hide loading screen
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
    }, 2000);

    // Initialize Three.js
    initThreeJS();

    // Render content
    renderProjectCards();
    renderSkills();
    setupContactForm();

    // Load dynamic contact information
    loadContactInfo();

    // Event listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('scroll', onScroll);
    window.addEventListener('click', onPlanetClick);

    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('href');
            smoothScroll(target);
        });
    });

    // Mobile menu toggle
    document.querySelector('.nav-toggle').addEventListener('click', toggleMobileMenu);

    // CTA buttons
    document.querySelector('.cta-button.primary').addEventListener('click', () => {
        smoothScroll('#projects');
    });

    document.querySelector('.cta-button.secondary').addEventListener('click', () => {
        smoothScroll('#contact');
    });

    // Modal close
    document.querySelector('.modal-close').addEventListener('click', closeModal);
    document.getElementById('project-modal').addEventListener('click', (e) => {
        if (e.target.id === 'project-modal') {
            closeModal();
        }
    });

    // Initialize Easter eggs
    initKonamiCode();

    // Dynamic background based on time
    updateBackgroundByTime();
    setInterval(updateBackgroundByTime, 60000); // Update every minute
});

// Update background colors based on time of day
function updateBackgroundByTime() {
    const hour = new Date().getHours();
    let color1, color2;

    if (hour >= 6 && hour < 12) {
        // Morning - warm tones
        color1 = 0xff6b6b;
        color2 = 0xffd93d;
    } else if (hour >= 12 && hour < 18) {
        // Afternoon - bright tones
        color1 = 0x00ffff;
        color2 = 0xff00ff;
    } else if (hour >= 18 && hour < 22) {
        // Evening - sunset tones
        color1 = 0xff6b9d;
        color2 = 0xfeca57;
    } else {
        // Night - cool tones
        color1 = 0x4834d4;
        color2 = 0x686de0;
    }

    // Update particle colors gradually
    if (particles[0]) {
        const colors = particles[0].geometry.attributes.color.array;
        for (let i = 0; i < colors.length; i += 3) {
            const targetColor = i % 2 === 0 ? color1 : color2;
            colors[i] += ((targetColor >> 16) & 255) / 255 - colors[i];
            colors[i + 1] += ((targetColor >> 8) & 255) / 255 - colors[i + 1];
            colors[i + 2] += (targetColor & 255) / 255 - colors[i + 2];
        }
        particles[0].geometry.attributes.color.needsUpdate = true;
    }
}

// Performance optimization - pause animations when not in viewport
let isAnimating = true;
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        isAnimating = false;
    } else {
        isAnimating = true;
        animate();
    }
});