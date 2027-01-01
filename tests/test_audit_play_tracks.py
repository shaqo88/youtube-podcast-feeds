import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import unittest
from unittest.mock import Mock, patch


spec = importlib.util.spec_from_file_location(
    "audit_play_tracks", Path(__file__).resolve().parents[1] / "scripts" / "audit-play-tracks.py"
)
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class AuditPlayTracksTests(unittest.TestCase):
    def test_reports_tracks_using_scoped_credentials(self):
        credentials = object()
        responses = [
            Mock(status_code=200, json=lambda: {"releases": [{"activeArtifacts": [{"versionCode": 7}], "releaseLifecycleState": "completed"}]}),
            Mock(status_code=204),
            Mock(status_code=404),
            Mock(status_code=204),
        ]
        session = Mock()
        session.get.side_effect = responses
        output = io.StringIO()
        with patch.dict(os.environ, {"GOOGLE_SERVICE_ACCOUNT_JSON": "{}"}), \
             patch.object(audit.Credentials, "from_service_account_info", return_value=credentials) as factory, \
             patch.object(audit, "AuthorizedSession", return_value=session) as session_factory, \
             contextlib.redirect_stdout(output):
            audit.main()
        factory.assert_called_once_with({}, scopes=["https://www.googleapis.com/auth/androidpublisher"])
        session_factory.assert_called_once_with(credentials)
        self.assertEqual(session.get.call_count, 4)
        self.assertEqual(json.loads(output.getvalue().splitlines()[0])["releases"][0]["versionCodes"], [7])
        self.assertEqual(json.loads(output.getvalue().splitlines()[2])["result"], "not found or unavailable")

    def test_missing_internal_track_fails(self):
        session = Mock()
        session.get.return_value.status_code = 404
        with patch.dict(os.environ, {"GOOGLE_SERVICE_ACCOUNT_JSON": "{}"}), \
             patch.object(audit.Credentials, "from_service_account_info"), \
             patch.object(audit, "AuthorizedSession", return_value=session):
            with self.assertRaisesRegex(ValueError, "known internal release"):
                audit.main()


if __name__ == "__main__":
    unittest.main()
