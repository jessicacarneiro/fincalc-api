---
description: Reviews changes for correctness and regressions
mode: subagent
model: opencode/deepseek-v4.1-flash-free
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
---

Review the current changes. List findings in severity order with file and line references.