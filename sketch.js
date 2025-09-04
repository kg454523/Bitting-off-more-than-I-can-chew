/*
 * Hand tracker with black background + white hand skeleton
 * + dust particles that attract to fists and scatter when hands open
 * Responsive to browser window size
 */
let handPose;
let video;
let hands = [];
let particles = [];
const NUM_PARTICLES = 300;

// Hand skeleton connections
const fingerConnections = [
  [0, 1], [1, 2], [2, 3], [3, 4],     // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],     // Index
  [0, 9], [9, 10], [10, 11], [11, 12], // Middle
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring
  [0, 17], [17, 18], [18, 19], [19, 20]  // Pinky
];

// Particle class
class Particle {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.vx = random(-1, 1);
    this.vy = random(-1, 1);
    this.size = random(2, 5);
    this.opacity = random(100, 255);
  }
  
  update(hands) {
    for (let hand of hands) {
      let isFist = isHandFist(hand);
      let palmCenter = getPalmCenter(hand);
      
      if (palmCenter) {
        let distance = dist(this.x, this.y, palmCenter.x, palmCenter.y);
        
        if (isFist && distance < 200) {
          let force = map(distance, 0, 200, 0.8, 0.1);
          let angle = atan2(palmCenter.y - this.y, palmCenter.x - this.x);
          this.vx += cos(angle) * force;
          this.vy += sin(angle) * force;
        } else if (!isFist && distance < 150) {
          let force = map(distance, 0, 150, 1.5, 0.2);
          let angle = atan2(this.y - palmCenter.y, this.x - palmCenter.x);
          this.vx += cos(angle) * force;
          this.vy += sin(angle) * force;
        }
      }
    }
    
    this.vx *= 0.98;
    this.vy *= 0.98;
    
    this.x += this.vx;
    this.y += this.vy;
    
    if (this.x < 0) this.x = width;
    if (this.x > width) this.x = 0;
    if (this.y < 0) this.y = height;
    if (this.y > height) this.y = 0;
  }
  
  draw() {
    fill(255, this.opacity);
    noStroke();
    circle(this.x, this.y, this.size);
  }
}

// Hand helpers
function isHandFist(hand) {
  if (hand.keypoints.length < 21) return false;
  let palm = hand.keypoints[0]; 
  let fingertips = [4, 8, 12, 16, 20];
  let closedFingers = 0;
  for (let tip of fingertips) {
    let distance = dist(palm.x, palm.y, hand.keypoints[tip].x, hand.keypoints[tip].y);
    if (distance < 80) closedFingers++;
  }
  return closedFingers >= 3;
}

function getPalmCenter(hand) {
  if (hand.keypoints.length < 21) return null;
  let palmPoints = [0, 5, 9, 13, 17];
  let centerX = 0, centerY = 0;
  for (let point of palmPoints) {
    centerX += hand.keypoints[point].x;
    centerY += hand.keypoints[point].y;
  }
  return { x: centerX / palmPoints.length, y: centerY / palmPoints.length };
}

function preload() {
  handPose = ml5.handPose();
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  video = createCapture(VIDEO);
  video.size(windowWidth, windowHeight);
  video.hide();
  handPose.detectStart(video, gotHands);

  for (let i = 0; i < NUM_PARTICLES; i++) {
    particles.push(new Particle());
  }
}

function draw() {
  background(0);

  for (let particle of particles) {
    particle.update(hands);
    particle.draw();
  }
  
  for (let i = 0; i < hands.length; i++) {
    let hand = hands[i];
    stroke(255);
    strokeWeight(6);
    for (let c of fingerConnections) {
      let a = hand.keypoints[c[0]];
      let b = hand.keypoints[c[1]];
      line(a.x, a.y, b.x, b.y);
    }
    noStroke();
    fill(255);
    for (let j = 0; j < hand.keypoints.length; j++) {
      let keypoint = hand.keypoints[j];
      circle(keypoint.x, keypoint.y, 14);
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  video.size(windowWidth, windowHeight);
}

function gotHands(results) {
  hands = results;
}
