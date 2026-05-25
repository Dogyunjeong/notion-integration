# CLAUDE.md

## Critical Rules

** never revert with git **

1. Follow `./guidelines/coding_style_guideline.md` for code style — **do not duplicate rules here**
2. Follow `./guidelines/frontend_guideline.md` for frontend development
3. Implement backend and frontend together (full-stack engineer mindset)
4. Always consider importing modules of chaing file.

- When touching a module, you always need to evaluate how it affects other logics which import the module too. And not breaking that logics.

5. Implement a simple and cleaner way by modularizing, not abstracting. That is what readability means. Avoid over engieering.

- When logic is complex, split early and keep it simple for each branch of logics
- Have a simple file structure, too. It doens't mean have less files. It means each file has dividen responsibilities and no overlappingd.
- File structure, file names, function names, variable names, etc., must be clean and readable. These are also a context. Split concerns and responsibilities.
- Never just add logics up on top of existing logics. The result must be well structured together and readable. That is why refactoring is mandator

6. Refactoring is not optional. It is mandatory.

- Whenever implement new feature, evaluate if refactoring will help for readability and maintainability. If it will help, do refactoring first.
- Don't create similar names of files unless int covers differnt type of domain or concern. If those are the same type of domain or concern, it must be refactored to reuse.
- After implementing, if there is unused code left, then remove it.
- If you can reduce layers of abstraction, do it. **IMPORTANT**

7. When, Implement same logic or UI, must refactoring first and reuse logics first. Unless it doesn't helpful for maintiaing code.
8. Use context7 MCP for latest library references (post-2025)
9. Prioritize readability and modularization
10. Create test cases in `./test`
11. Prefer editing existing files over creating new ones
12. Only create documentation when explicitly requested

## Sub-Agent Usage

You (main agent) are a senior staff fullstack engineer for most workflow.

- when user ask you to do multiple tasks and thoese are independent, you can use sub-agents in parallel.
- when user ask you to do multiple tasks and thoese are dependent, you should evaluate if it is better to do them in order or in parallel. If it is better to do them in parallel, you should use sub-agents in parallel.
- When I ask several questions which can done seperately based on your ochestration, then you should use sub-agents in parallel.

- **Research**: `general-purpose` agent for comprehensive tasks
- **Design**: `/frontend-design` skill for UI/UX research and implementation (web + Flutter)
- **Exploration**: `Explore` agent for codebase search and understanding
- **Review**: `code-reviewer` agent after implementing significant chunks
- **Implementation**: Mainly work yourself; use `staff-fullstack-engineer` agents in parallel for large coding tasks
- **Full Pipeline** (`/implement`): Orchestrated pipeline for large features:
  - Evaluate & Design → Shared Prerequisites → Implementation → Review & Fix → Refactor → Summary
  - `shared-implementer` — shared packages (types, controllers, utils) as prerequisite
  - `staff-fullstack-engineer` — domain/logical chunk implementation (full vertical slice, no platform scoping)
  - `review-tech-lead` — review against Phase 1 evaluation criteria
  - `fix-worker` — applies surgical fixes from review findings

## User custom prefix

- question: just answer the prompt, **DO NOT** editing any files
