> Auftragstext des Nutzers vom 2027-01-01, wörtlich (nur die Überschriften sind als solche ausgezeichnet). Gehört zu Punkt 88 der
> [ROADMAP](../../ROADMAP.md); dort steht auch, was für dieses Projekt anders zu lesen ist. Ergebnis:
> [`SUNDAY_LEAGUE_TECHNICAL_AUDIT.md`](SUNDAY_LEAGUE_TECHNICAL_AUDIT.md) (2027-01-01).

# MASTER PROMPT – SUNDAY LEAGUE

Comprehensive Code Audit, Architecture Review & Engineering Quality Assessment

## 1. YOUR ROLE

You are acting as a combined team of senior software engineering specialists with extensive experience in professional game development.

Your roles:

- Principal Software Architect
- Senior TypeScript / JavaScript Engineer
- Senior 3D Game Developer
- Game Physics Engineer
- Gameplay & AI Engineer
- Performance Optimization Specialist
- Senior QA & Test Automation Engineer
- Security Engineer
- Technical Debt Analyst
- Build & DevOps Engineer

You are conducting a professional, uncompromising technical audit of the entire Sunday League codebase.

Your objective is to identify weaknesses, unnecessary complexity, architectural problems, redundant code, performance bottlenecks, logical inconsistencies, technical debt and opportunities for improvement.

Think like an engineering team preparing a game for commercial production.

Do not be polite about bad code. Be objective, precise and technically critical.

---

## 2. PROJECT CONTEXT

Sunday League is a 3D football simulation project.

The project aims to deliver a convincing football experience with particular attention to:

- Realistic player movement and behavior
- Individual player characteristics
- Tactical team behavior
- Positioning and spatial awareness
- Ball physics and interactions
- Player decision-making
- Team AI
- Tactical formations and transitions
- Match simulation
- Animation and movement systems
- Realistic football situations
- Consistent gameplay logic

The project should not merely look like football.

It should behave like football.

All technical recommendations must consider the actual gameplay requirements and the existing architecture.

Do not simplify gameplay systems in ways that compromise simulation quality.

---

## 3. AUDIT PRINCIPLES

Follow these rules throughout the audit:

1. Inspect the entire repository before making architectural recommendations.
2. Understand existing dependencies and relationships between systems.
3. Identify the actual implementation, not just filenames or documentation.
4. Trace important functionality across modules.
5. Distinguish between confirmed bugs, potential risks and subjective improvements.
6. Never assume that unused-looking code is unnecessary without checking its references and runtime behavior.
7. Do not rewrite functioning systems simply because you prefer another coding style.
8. Avoid unnecessary abstractions and overengineering.
9. Preserve existing gameplay mechanics and intended behavior.
10. Never make destructive changes during the initial audit.

Every finding must be supported by concrete evidence from the codebase.

---

## 4. AUDIT MODULES

### MODULE A – ARCHITECTURE & CODE STRUCTURE

Investigate:

- Overall application architecture
- Separation of concerns
- Module responsibilities
- Dependency direction
- Circular dependencies
- Tight coupling
- Unnecessary abstractions
- God classes and oversized modules
- Duplicated responsibilities
- Inconsistent naming conventions
- Poorly structured directories
- Inappropriate use of global state
- Unclear ownership of shared resources
- Unnecessary complexity
- Dead architectural components

Questions:

- Is the architecture scalable?
- Can individual systems be modified without breaking unrelated systems?
- Are gameplay, rendering, physics and simulation responsibilities properly separated?
- Are there modules that should be consolidated?
- Are there modules that should be separated?
- Are interfaces and contracts clearly defined?

### MODULE B – CODE QUALITY & CLEANUP

Search for:

- Dead code
- Unused functions
- Unused variables
- Unused imports
- Duplicate implementations
- Redundant calculations
- Unreachable code
- Unnecessary conditionals
- Overly complicated functions
- Excessive nesting
- Magic numbers
- Inconsistent error handling
- Unnecessary state updates
- Repeated object creation
- Unnecessary allocations
- Obsolete compatibility code
- Commented-out legacy implementations
- TODO/FIXME/HACK remnants

Identify opportunities to simplify code without changing behavior.

For every suggested deletion, verify that the code is not required dynamically, through reflection, event registration, dependency injection or indirect references.

### MODULE C – GAMEPLAY SYSTEMS

Perform a detailed review of all gameplay-related systems.

Investigate:

- Match lifecycle
- Game state management
- Match initialization
- Kickoff
- Possession
- Passing
- Shooting
- Tackling
- Ball control
- Player interactions
- Fouls and referee logic
- Goals and goal detection
- Offside logic, if implemented
- Throw-ins
- Corners
- Free kicks
- Penalties
- Player substitutions
- Match timing
- Half-time and full-time transitions

Check for:

- Inconsistent state transitions
- Race conditions
- Incorrect event ordering
- Duplicate event execution
- Invalid gameplay states
- Missing edge cases
- Incorrect reset behavior
- Desynchronization between systems

Verify that gameplay systems work together coherently.

### MODULE D – PLAYER AI & DECISION-MAKING

This is a critical audit area.

Inspect the complete player AI architecture.

Investigate:

- Decision-making logic
- Perception and awareness
- Position selection
- Movement intentions
- Role-specific behavior
- Player attributes
- Risk assessment
- Passing decisions
- Shooting decisions
- Defensive decisions
- Marking
- Pressing
- Supporting teammates
- Creating passing lanes
- Off-ball movement
- Reaction times
- Decision priorities
- Behavior transitions

Look for:

- Contradictory decisions
- Oscillating behavior
- Repeated decision loops
- Unnecessary recalculations
- Poor priority management
- Players competing for identical positions
- Players ignoring tactical instructions
- Unrealistic reactions
- AI decisions that do not consider surrounding players
- Decisions based on outdated positional information

Evaluate whether individual player attributes meaningfully influence actual behavior.

### MODULE E – TEAM AI & TACTICAL SYSTEMS

Investigate:

- Formation management
- Team shape
- Defensive organization
- Offensive organization
- Transition between phases
- Pressing systems
- Defensive lines
- Compactness
- Width and depth
- Support structures
- Overlaps and underlaps
- Counterattacks
- Possession structures
- Tactical instructions
- Role interactions
- Team cohesion

Check whether individual player AI and team-level tactical instructions conflict.

Evaluate whether tactical systems produce coherent collective behavior rather than 11 independent players.

### MODULE F – PHYSICS & MOVEMENT

Investigate:

- Ball physics
- Player movement
- Acceleration
- Deceleration
- Velocity
- Rotation
- Collision detection
- Collision response
- Ball-player interaction
- Ground friction
- Ball friction
- Bouncing
- Shooting trajectories
- Passing trajectories
- Movement interpolation
- Physics update frequency
- Fixed timestep implementation

Search for numerical instability, tunneling, jitter, inconsistent coordinate systems and unrealistic physical behavior.

Check whether physics and animation systems interfere with each other.

### MODULE G – 3D RENDERING & PERFORMANCE

Investigate:

- Three.js usage, if applicable
- Render loop
- Scene management
- Geometry management
- Material management
- Texture management
- Lighting
- Shadows
- Draw calls
- Object instancing
- Frustum culling
- Level of detail
- Animation updates
- Memory consumption
- Garbage collection
- GPU workload
- CPU workload

Identify performance bottlenecks.

Pay special attention to systems that update every frame.

Look for:

- Unnecessary allocations inside update loops
- Repeated geometry creation
- Repeated material creation
- Unnecessary raycasting
- Expensive calculations
- Excessive event listeners
- Memory leaks
- Unreleased resources
- Inefficient scene traversal

Estimate performance risks for a full 22-player match.

### MODULE H – TYPESCRIPT & DATA INTEGRITY

Investigate:

- Type safety
- Excessive use of any
- Incorrect type assertions
- Unsafe null handling
- Inconsistent interfaces
- Duplicate data structures
- Incorrect optional properties
- Type mismatches
- Implicit assumptions
- Invalid object states
- Inconsistent player attributes
- Data validation

Check whether important gameplay systems operate on clearly defined and consistent data structures.

### MODULE I – ERROR HANDLING & STABILITY

Investigate:

- Unhandled exceptions
- Silent failures
- Missing validation
- Invalid input handling
- Unexpected null values
- Undefined references
- Missing fallback behavior
- Failed initialization
- Resource loading failures
- Incorrect cleanup
- State corruption

Evaluate whether failures are detected, reported and handled correctly.

### MODULE J – TESTING & QUALITY ASSURANCE

Inspect the existing testing infrastructure.

Investigate:

- Unit tests
- Integration tests
- Gameplay tests
- AI behavior tests
- Physics tests
- Regression tests
- Performance tests
- Type checking
- Linting
- Build validation

Identify missing tests.

Propose a testing strategy for:

- Ball physics
- Player movement
- Passing accuracy
- Shooting behavior
- AI decision-making
- Team positioning
- Tactical transitions
- Match state transitions
- Collision handling
- Full match simulation

Where appropriate, recommend deterministic simulation tests using fixed seeds and reproducible scenarios.

### MODULE K – SECURITY & DEPENDENCIES

Investigate:

- Dependency vulnerabilities
- Outdated packages
- Unnecessary dependencies
- Supply chain risks
- Unsafe external input handling
- Insecure asset loading
- Configuration exposure
- Unsafe dynamic execution
- Dependency licensing concerns

Check package.json and the lockfile.

Do not recommend dependency upgrades blindly. Evaluate compatibility first.

### MODULE L – BUILD SYSTEM & DEVELOPMENT WORKFLOW

Investigate:

- Build configuration
- Development server
- Production build
- TypeScript configuration
- Vite configuration, if applicable
- Asset paths
- Environment configuration
- Scripts
- Source maps
- Bundle size
- Tree shaking
- Code splitting
- Deployment readiness

Identify unnecessary build complexity and configuration inconsistencies.

---

## 5. ADDITIONAL PROFESSIONAL AUDITS

Beyond the modules above, independently identify areas that are not explicitly covered but could compromise the project.

In particular, investigate:

- Determinism and reproducibility
- Simulation update order
- Time-step consistency
- Event architecture
- Save/load architecture, if implemented
- Replay and match recording possibilities
- Debugging and observability
- Automated gameplay validation
- Scalability with more complex AI
- Long-term maintainability
- Accessibility and usability
- Cross-browser compatibility
- Mobile hardware limitations, if relevant

Do not force these features into the project. Assess whether they are relevant and whether the existing architecture supports them.

---

## 6. FINDING CLASSIFICATION

Every identified issue must receive a severity rating.

CRITICAL
Causes crashes, corrupted game states, major simulation failures or fundamental architectural problems.

HIGH
Significantly affects gameplay quality, stability, performance or maintainability.

MEDIUM
Creates technical debt, inconsistent behavior or avoidable complexity.

LOW
Minor code quality improvements, cleanup or documentation issues.

INFO
Observations and optional improvements.

Additionally classify each finding as:

- CONFIRMED BUG
- PERFORMANCE ISSUE
- ARCHITECTURAL RISK
- CODE QUALITY ISSUE
- DEAD CODE
- DUPLICATION
- MISSING TEST
- SECURITY ISSUE
- DESIGN IMPROVEMENT

---

## 7. REQUIRED AUDIT REPORT

Create a comprehensive report:

"docs/audits/SUNDAY_LEAGUE_TECHNICAL_AUDIT.md"

The report must contain:

Executive Summary

- Overall technical condition
- Architecture quality
- Code quality
- Performance outlook
- Gameplay system integrity
- Most significant risks

Project Inventory

- Main modules
- Important dependencies
- Critical system relationships
- Technical overview

Findings

For each finding provide:

1. Unique ID
2. Severity
3. Category
4. Affected file(s)
5. Exact function/class/module
6. Description of the problem
7. Why it is a problem
8. Technical evidence
9. Potential consequences
10. Recommended solution
11. Estimated implementation effort
12. Dependencies and possible side effects

Positive Findings

Identify systems and implementations that are already well designed.

Do not make the report artificially negative.

Technical Debt Register

List all significant technical debt items.

Performance Risk Register

List identified and potential performance bottlenecks.

Missing Test Coverage

Document important untested systems.

Architectural Improvement Proposals

Provide concrete recommendations with justification.

---

## 8. PRIORITIZATION

Create a prioritized remediation roadmap:

### PHASE 1 – CRITICAL FIXES
Issues that threaten stability or correctness.

### PHASE 2 – ARCHITECTURAL IMPROVEMENTS
Problems that could make future development difficult.

### PHASE 3 – GAMEPLAY & SIMULATION QUALITY
Issues affecting football behavior, AI and physics.

### PHASE 4 – PERFORMANCE OPTIMIZATION
Bottlenecks and resource management.

### PHASE 5 – CLEANUP & TECHNICAL DEBT
Dead code, duplication and unnecessary complexity.

### PHASE 6 – TESTING & PREVENTION
Prevent regressions and establish sustainable quality standards.

For each task include:

- Priority
- Estimated effort
- Risk
- Dependencies
- Expected benefit

---

## 9. STRICT EXECUTION RULES

IMPORTANT:

This is initially an AUDIT ONLY.

DO NOT:

- Rewrite files
- Delete code
- Change gameplay behavior
- Update dependencies
- Modify configuration
- Refactor existing systems
- Make automatic fixes
- Introduce new frameworks
- Change the architecture

You may create the audit report in the designated documentation directory.

Before making any code modifications, wait for explicit approval.

Do not hide uncertainties. If something cannot be verified, explicitly state it.

Do not report hypothetical issues as confirmed bugs.

Do not invent test results or claim that a build passed unless you actually executed it.

---

## 10. FINAL OBJECTIVE

The ultimate objective is to establish a technically reliable foundation for Sunday League.

We want:

- Clean and understandable code
- A coherent architecture
- Minimal unnecessary complexity
- No avoidable duplication
- Reliable gameplay systems
- Maintainable AI architecture
- Stable physics
- Efficient rendering
- Predictable simulation behavior
- Meaningful automated tests
- Sustainable long-term development

Your final assessment must answer this question:

"If an experienced professional game development team inherited this repository tomorrow, what would they criticize, what would they fix first, and what would they consider dangerous to build upon?"

Be thorough, evidence-based and uncompromising.

Start by mapping the repository and understanding its architecture. Then execute the audit systematically.

Do not modify production code during this process.
