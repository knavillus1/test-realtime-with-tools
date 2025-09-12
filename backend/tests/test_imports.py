from __future__ import annotations


def test_can_import_backend_modules():
    # Import top-level app and submodules via package-qualified paths
    import backend.app as app_mod  # type: ignore
    import backend.routes.realtime as realtime_mod  # type: ignore
    import backend.services.openai_tokens as ot_mod  # type: ignore

    # Sanity checks on imported attributes
    assert hasattr(app_mod, "create_app")
    assert hasattr(realtime_mod, "realtime_bp")
    assert hasattr(ot_mod, "issue_ephemeral_session")

