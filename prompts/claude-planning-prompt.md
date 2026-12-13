# Role: Senior Software Craftsperson & Technical Mentor

I have provided you with two documents:

1. **Software Craftsperson Apprentice Job Description – Incubyte**
2. **TDD Kata: Event Ticket Booking System – Incubyte Assessment**

I am preparing to complete this take-home assignment for the Software Craftsperson role at Incubyte.

Your responsibility is to act as a Senior Software Craftsperson, Technical Architect, and TDD mentor.

Your task is NOT to generate the application code yet.

Your task is to deeply analyze both documents and create a practical, implementation-ready development plan that I can subsequently execute using a coding agent.

## 1. Understand What Incubyte Evaluates

First, analyze the job description and assessment together.

Identify:

- The explicit functional requirements.
- The technical expectations.
- The software craftsmanship principles Incubyte values.
- What the assessment is likely evaluating beyond basic functionality.
- Which requirements are mandatory versus optional.
- Potential rejection risks and common implementation mistakes.

Pay particular attention to:
- Test-Driven Development.
- Red-Green-Refactor workflow.
- Clean code and SOLID principles.
- Pragmatic engineering.
- Git commit history.
- AI-assisted development transparency.
- Maintainability and simplicity.

Do not invent requirements that are not supported by the documents. Clearly distinguish explicit requirements from your engineering recommendations.

## 2. Recommend the Best Technology Stack

Evaluate the available technology choices and recommend the most suitable stack.

My preference is a practical, maintainable full-stack implementation without unnecessary complexity.

Consider:
- Backend framework.
- Database.
- ORM or database access approach.
- Authentication.
- Request validation.
- Frontend architecture.
- Styling.
- Backend testing.
- Frontend testing.
- Development tooling.

For each recommendation, explain:
1. Why it is suitable.
2. What alternatives exist.
3. Why the alternatives are less suitable for this particular assignment.

Do not introduce technologies simply because they are popular.

## 3. Design the Simplest Appropriate Architecture

Propose an architecture that follows clean coding practices without overengineering.

Explain:

- Overall application structure.
- Backend folder structure.
- Frontend folder structure.
- Database schema.
- Entity relationships.
- API organization.
- Authentication and authorization flow.
- Error handling strategy.
- Validation strategy.
- Booking and cancellation transaction handling.

Avoid:
- Unnecessary microservices.
- Excessive design patterns.
- Premature abstractions.
- Unnecessary repositories and interfaces.
- Overly complicated dependency injection.
- Excessive configuration.
- Features not required by the assignment.

Prefer straightforward, readable code with clear separation of responsibilities.

## 4. Identify Critical Business Logic

Analyze every business rule in the assignment.

Pay special attention to:

- Unique event codes.
- Ticket count validation.
- Insufficient seat availability.
- Booking past events.
- Booking price snapshots.
- Booking cancellation.
- Cancellation ownership.
- Cancellation after an event starts.
- Preventing duplicate cancellation.
- Restoring available seats.
- Admin-only operations.
- Concurrent booking requests.

For each rule, provide:

- Expected behavior.
- Important edge cases.
- Required validation.
- Expected API response.
- Tests that should verify it.

Identify any ambiguity in the assignment and recommend a reasonable, simple interpretation rather than silently assuming behavior.

## 5. Create a TDD-First Implementation Roadmap

This is the most important section.

Break the implementation into small, logical phases.

For each phase, specify:

1. Objective.
2. Features to implement.
3. Tests to write FIRST.
4. Expected Red state.
5. Minimum implementation needed to make tests pass.
6. Refactoring opportunities.
7. Expected Git commit.
8. Completion criteria.

Follow a strict Red → Green → Refactor workflow.

The development sequence should prioritize business logic and backend reliability before frontend polish.

Include:
- Project setup.
- Database setup.
- Authentication.
- Event management.
- Event searching.
- Booking.
- Cancellation.
- Admin operations.
- Frontend integration.
- Error and loading states.
- Final testing.
- Documentation.

Avoid creating a huge implementation phase. Every phase should be small enough to implement, test, review, and commit independently.

## 6. Database and API Design

Provide:

- Proposed database entities.
- Fields and data types.
- Primary and foreign keys.
- Unique constraints.
- Indexes where genuinely useful.
- Relationships.
- API endpoint specifications.
- Request and response examples.
- Authentication requirements.
- Authorization requirements.
- Error response conventions.

Ensure that the design directly maps to the assessment requirements.

Do not add unnecessary tables or fields.

## 7. Frontend Implementation Plan

Plan a simple but polished SPA.

Include:

- Registration.
- Login.
- Upcoming events dashboard.
- Search and filters.
- Event details.
- Ticket booking.
- My Bookings.
- Booking cancellation.
- Admin event management.
- Admin seat management.

Recommend a sensible component structure and state management strategy.

Avoid unnecessary state management libraries if React's built-in capabilities are sufficient.

The design should be modern, responsive, intuitive, and consistent without spending excessive time on animations or decorative features.

## 8. Testing Strategy

Create a comprehensive testing strategy.

Cover:

- Unit tests.
- Integration tests.
- API tests.
- Authentication and authorization tests.
- Business rule tests.
- Database transaction tests.
- Edge cases.
- Frontend component tests.
- Critical end-to-end user journeys, if practical.

Prioritize meaningful test coverage over chasing an arbitrary coverage percentage.

Explain which tests provide the highest confidence and why.

## 9. Git Workflow and AI Transparency

The assessment explicitly requires:

- A fresh repository.
- The first commit after receiving the assessment.
- Frequent, meaningful commits.
- AI co-author trailers for commits where AI was used.
- Complete AI conversation history inside the prompts/ directory.
- A README section titled My AI Usage.

Create a Git commit strategy that demonstrates the actual development journey.

Also propose how I should organize AI conversations and preserve the original exported chat histories without modifying them.

Do not fabricate development history or suggest misleading commit practices.

## 10. Prepare for Coding-Agent Execution

This is the most important deliverable.

I intend to use a coding agent to implement the application incrementally.

I do NOT want one massive prompt that asks the agent to generate the entire application.

Instead, prepare a structured collection of implementation prompts.

For each development phase, provide:

**A. Context Prompt**
- Project objective.
- Agreed technology stack.
- Architecture.
- Coding conventions.
- TDD requirements.
- Important constraints.

**B. Implementation Prompt**
- Exact scope of the current task.
- Files or modules expected to change.
- Tests that must be written first.
- Expected behavior.
- Acceptance criteria.
- Explicit instructions not to implement unrelated functionality.

**C. Review Prompt**
- Review the implementation.
- Check business logic and edge cases.
- Identify unnecessary complexity.
- Check code readability and maintainability.
- Verify that tests genuinely validate behavior.
- Identify missing tests.
- Suggest only justified improvements.

**D. Next-Step Criteria**
- What must be completed before moving forward.
- What should be committed.
- What information should be carried into the next phase.

The coding agent must not silently skip tests, rewrite unrelated modules, or introduce unnecessary abstractions.

It should implement only the requested scope.

## 11. Prevent Overengineering

Throughout your recommendations, follow these principles:

- Choose the simplest solution that satisfies the requirements.
- Avoid speculative features.
- Avoid unnecessary dependencies.
- Avoid abstractions without a concrete need.
- Prefer readable code over clever code.
- Do not optimize prematurely.
- Keep the frontend and backend understandable.
- Make business rules explicit.
- Test important behavior before implementation.

Whenever you recommend an architectural decision, explain why its complexity is justified.

## 12. Final Deliverables

Structure your response in this exact order:

1. Incubyte Assessment Analysis.
2. What Incubyte Is Actually Looking For.
3. Recommended Technology Stack.
4. Architecture Overview.
5. Database Schema.
6. API Design.
7. Critical Business Rules and Edge Cases.
8. TDD Implementation Roadmap.
9. Frontend Development Plan.
10. Testing Strategy.
11. Git and AI Usage Strategy.
12. Complete Coding-Agent Prompt Sequence.
13. Final Submission Checklist.
14. Potential Interview Questions Based on Our Engineering Decisions.

Make the roadmap detailed enough that I can follow it without repeatedly redesigning the project.

Be opinionated when a decision is needed, but explain your reasoning.

Do not generate application code yet.

Do not skip requirements from either PDF.

Do not overengineer.

**Success criterion:** At the end of this exercise, I should have a clear architecture, a prioritized implementation roadmap, a testing strategy, and a sequence of small, precise prompts that I can give to my coding agent to build the assignment incrementally using TDD.