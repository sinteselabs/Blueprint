"""Check actual CLI tool restrictions emitted by the shared session harness."""

import json
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from harness import run


class SessionProfileTests(unittest.TestCase):
    def command(self, plugin=False, **options):
        output = json.dumps({"type": "result", "result": "complete"}).encode("utf-8")
        with patch("harness.subprocess.run", return_value=SimpleNamespace(returncode=0, stdout=output)) as launch:
            run("test-cli", Path.cwd(), "Read the supplied input.", plugin=plugin, **options)
        return launch.call_args.args[0]

    def native_tools(self, command):
        start = command.index("--tools") + 1
        end = next(i for i in range(start, len(command)) if command[i].startswith("--"))
        return command[start:end]

    def test_read_only_overrides_requested_writes_and_web(self):
        command = self.command(read_only=True, extra_tools=("Write", "Bash"), web=True)
        self.assertEqual(self.native_tools(command), ["Read"])
        self.assertEqual(command[command.index("--allowedTools") + 1:command.index("--output-format")], ["Read"])
        self.assertIn("--strict-mcp-config", command)

    def test_planning_with_plugin_still_excludes_writes_shell_and_delegation(self):
        command = self.command(read_only=True, plugin=True, web=False)
        self.assertEqual(self.native_tools(command), ["Read"])
        self.assertNotIn("Write", self.native_tools(command))
        self.assertNotIn("Bash", self.native_tools(command))
        self.assertNotIn("Agent", self.native_tools(command))
        self.assertIn("--no-session-persistence", command)


if __name__ == "__main__":
    unittest.main()
