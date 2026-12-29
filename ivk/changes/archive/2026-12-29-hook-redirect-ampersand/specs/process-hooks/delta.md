# Spec delta: process-hooks

## ADDED Criteria

### Criterion: Every output redirect form names its file
Serves: A redirect into a named file is a write in every form the shell accepts
The tool-call hook's shell rules SHALL read the file named by an output redirect as a write to that file in each of these forms, also where the shell reader splits the line inside the redirect. The forms are:
- the redirect of both outputs with an ampersand after the sign, attached to the file or with a space before it, with or without a leading descriptor, in its appending and clobbering spellings;
- the redirect of both outputs with an ampersand before the sign, in its clobbering spellings;
- the clobber redirect, with a bar or an exclamation mark, attached or spaced, with or without a leading descriptor, and in its appending spellings.

Each rule that reads redirects (the hook files, the machine's hook settings, the project's installed ivk, the project's `config.yaml`) SHALL refuse a command that writes its file in one of these forms, quoted or not, with the same reason it gives for the plain redirect, in every harness and shell tool. A redirect whose ampersand is followed by a descriptor number or `-` SHALL name no file, as today. Every piece the reader splits off SHALL still be judged as a command of its own, as today, so that nothing the rules refused before is allowed. In the two cases that let a plain redirect write inside the system temporary folder (a fixture's `config.yaml`, a scratch copy's hook files), these forms SHALL stay refused, as a line those cases cannot place.

#### Scenario: Each form into a project's protected file is refused
- GIVEN a project that chose all four harnesses, with their hooks installed
- WHEN an agent's shell command writes a hook file or the project's `config.yaml` in each of the forms, attached or spaced, quoted or not, in each harness and each shell tool
- THEN each is refused with the reason the plain redirect into the same file gets
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into a protected file of the project is refused"`

#### Scenario: Each form into the machine's settings or the project's ivk is refused
- GIVEN a project that takes Claude Code's hooks from the machine, and a machine that holds them
- WHEN an agent's shell command writes the machine's settings or a file of the project's installed ivk in each of the forms
- THEN each is refused with the reason the plain redirect into the same file gets
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into the machine's settings or the project's ivk is refused"`

#### Scenario: Descriptors and other files pass as before
- GIVEN a project that chose all four harnesses, with their hooks installed
- WHEN an agent's shell command duplicates or closes a descriptor in each spelling, or writes a file no rule protects in each of the forms
- THEN each passes in each harness and each shell tool
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: descriptors and unprotected files pass as before"`
- BASELINE: the default branch already passes these; this change adds the test so that reading the new forms refuses none of them

#### Scenario: The temporary-folder cases do not take these forms
- GIVEN a project, a fixture and a scratch copy in the system temporary folder
- WHEN an agent's shell command writes the fixture's `config.yaml` or the scratch copy's hook settings in each of the forms
- THEN each is refused, while the plain redirect into the same file passes
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the temporary-folder cases do not take these forms"`

### Criterion: The corpus holds every redirect form
Serves: The shell-syntax corpus holds the forms
The corpus the hook tests generate SHALL hold each form above for each hook file and hook folder it names. Its recording SHALL be made again at the commit this change starts from, so that the comparison with that commit covers the forms. The everyday set SHALL hold commands that duplicate a descriptor.

#### Scenario: The corpus has the forms
- GIVEN the corpus the hook tests generate
- WHEN it is read for the redirect forms
- THEN each form is there for every hook file and hook folder, and the recording names the commit this change starts from and this corpus
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the corpus holds every redirect form"`
- REPLAY: none (its test reads only the test side: the corpus and its recording are under tests/, so on the code at red the present files already hold the forms)

#### Scenario: The everyday set duplicates descriptors
- GIVEN the everyday set of the hook tests
- WHEN it is read for commands that duplicate a descriptor
- THEN it holds at least one that sends the error output to the standard output, and one that sends the standard output to the error output
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the everyday set duplicates descriptors"`
- BASELINE: the commands this change adds to the everyday set pass on the default branch; the test keeps them in the set
