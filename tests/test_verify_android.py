import pathlib
import tempfile
import unittest
import zipfile
import warnings

from tools.verify_android import check_permissions, verify


class ApkAssetTests(unittest.TestCase):
    def test_manifest_permission_allowlist(self):
        package = "package: br.com.juniordev830.cycling\n"
        check_permissions(package)
        check_permissions(package + "permission: br.com.juniordev830.cycling.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION\n")
        check_permissions(package + "uses-permission: name='br.com.juniordev830.cycling.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'\n")
        for bad in ("", "unrecognized output", "package: other.app\n", package + package,
                    package + "permission: other.app.permission\n", package + "malformed line\n", package + "uses-permission: name='android.permission.INTERNET'",
                    package + "uses-permission-sdk-23: name='android.permission.CAMERA'",
                    package + "uses-permission: name='other.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'"):
            with self.assertRaises(ValueError):
                check_permissions(bad)

    def test_exact_stage_bytes_and_known_generated_profiles(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            stage = root / "stage"
            stage.mkdir()
            (stage / "atlas.html").write_bytes(b"synthetic")
            apk = root / "debug.apk"

            def pack(entries):
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore", UserWarning)
                    with zipfile.ZipFile(apk, "w") as archive:
                        for name, payload in entries:
                            archive.writestr(name, payload)

            good = [("assets/atlas.html", b"synthetic")]
            pack(good)
            self.assertEqual(verify(apk, stage), (1, ()))
            # Android Gradle may add only these known profile metadata files.
            profiles = [("assets/dexopt/baseline.prof", b"profile"),
                        ("assets/dexopt/baseline.profm", b"metadata")]
            pack(good + profiles)
            self.assertEqual(verify(apk, stage), (1, tuple(name for name, _ in profiles)))

            for entries in ([], [("assets/atlas.html", b"changed")],
                            good + [("assets/private.json", b"synthetic")],
                            good + [("assets/../outside.txt", b"synthetic")],
                            good + [("assets/atlas.html", b"duplicate")],
                            good + [("assets/dexopt/unexpected.bin", b"x")]):
                with self.subTest(entries=entries):
                    pack(entries)
                    with self.assertRaises(ValueError):
                        verify(apk, stage)


if __name__ == "__main__":
    unittest.main()
