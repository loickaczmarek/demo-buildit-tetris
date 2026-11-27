# Craft Principles

Canonical definitions used by the build and validate phases. Skills reference this file instead of repeating the definitions.

## DRY — Don't Repeat Yourself
Each piece of knowledge or logic has one authoritative place.
Violation signs: duplicated logic, copy-pasted blocks, the same rule encoded in several files.

## KISS — Keep It Simple, Stupid
Prefer the simplest solution that correctly solves the problem.
Violation signs: needless abstractions, premature generalisation, indirection with no caller benefit.

## YAGNI — You Aren't Gonna Need It
Implement only what is required now.
Violation signs: unused parameters, untested code paths, options with no consumer, speculative future-proofing.
