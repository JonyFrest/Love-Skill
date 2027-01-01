# Other agents
Install with `python love_skill.py install generic --generic-root /path/to/host/skills` or copy the verified love folder into the supported skill location. Invoke via host's documented mechanism or reference SKILL.md explicitly. Generic host detection is not claimed.

Use a canonical absolute skills directory with no symbolic links, junctions, or reparse points in its ancestors. On macOS, temporary paths under /var may resolve to /private/var; pass the resolved path instead. This restriction protects managed installation targets.
