"""Exercise container replacement and rollback without Docker, SSH or AWS."""
import gzip
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('lightsail.sh').resolve()
REVISION = 'a' * 40
MOCK_DOCKER = '''#!/usr/bin/env python3
import json, os, sys
from pathlib import Path
path = Path(os.environ['MOCK_STATE'])
state = json.loads(path.read_text())
a = sys.argv[1:]
state['calls'].append(a)
code = 0
if a[0] == 'info': pass
elif a[0] == 'load': sys.stdin.buffer.read()
elif a[:2] == ['image', 'inspect']: pass
elif a[:2] == ['image', 'rm']: pass
elif a[:2] == ['container', 'inspect']:
 code = 0 if a[2] in state['containers'] else 1
elif a[0] == 'inspect': print(state['containers'][a[-1]]['image'])
elif a[0] == 'rename': state['containers'][a[2]] = state['containers'].pop(a[1])
elif a[0] == 'stop': state['containers'][a[-1]]['running'] = False
elif a[0] == 'start': state['containers'][a[-1]]['running'] = True
elif a[0] == 'run':
 state['containers']['parth-backend'] = {'image': a[-1], 'running': True}
 code = int(os.environ.get('FAIL_RUN', '0'))
elif a[0] == 'exec': code = int(os.environ.get('FAIL_HEALTH', '0'))
elif a[0] == 'rm': state['containers'].pop(a[-1], None)
else: raise RuntimeError(a)
path.write_text(json.dumps(state))
sys.exit(code)
'''

class DeploymentTest(unittest.TestCase):
    def deploy(self, existing=False, fail_health=False, fail_run=False):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            (home / 'parth-deploy').mkdir()
            binary = home / 'bin'
            binary.mkdir()
            for name, content in {
                'docker': MOCK_DOCKER,
                # Env-file existence is checked on the real server; mock it here.
                'sudo': '#!/bin/bash\nshift\nif [[ "$1" == test ]]; then exit 0; fi\nexec "$@"\n',
                'sleep': '#!/bin/sh\nexit 0\n',
            }.items():
                executable = binary / name
                executable.write_text(content)
                executable.chmod(0o755)
            archive = home / 'parth-deploy' / f'backend-{REVISION}.tar.gz'
            with gzip.open(archive, 'wb') as stream:
                stream.write(b'mocked image')
            state_path = home / 'state.json'
            containers = {'parth-backend': {'image': 'parth-backend:old', 'running': True}} if existing else {}
            state_path.write_text(json.dumps({'containers': containers, 'calls': []}))
            env = {**os.environ, 'HOME': temp, 'PATH': f'{binary}:{os.environ["PATH"]}',
                   'MOCK_STATE': str(state_path), 'FAIL_HEALTH': str(int(fail_health)),
                   'FAIL_RUN': str(int(fail_run))}
            result = subprocess.run(['bash', str(SCRIPT), REVISION], env=env, capture_output=True, text=True)
            return result, json.loads(state_path.read_text()), archive.exists()

    def test_first_deployment(self):
        result, state, archive_exists = self.deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(state['containers']['parth-backend']['image'], f'parth-backend:{REVISION}')
        self.assertFalse(archive_exists)

    def test_success_replaces_previous(self):
        result, state, _ = self.deploy(existing=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn('parth-backend-previous', state['containers'])
        self.assertEqual(state['containers']['parth-backend']['image'], f'parth-backend:{REVISION}')

    def test_unhealthy_candidate_restores_previous(self):
        result, state, _ = self.deploy(existing=True, fail_health=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(state['containers'], {'parth-backend': {'image': 'parth-backend:old', 'running': True}})

    def test_failed_start_restores_previous(self):
        result, state, _ = self.deploy(existing=True, fail_run=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(state['containers'], {'parth-backend': {'image': 'parth-backend:old', 'running': True}})

if __name__ == '__main__':
    unittest.main()
