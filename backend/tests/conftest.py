"""Formato legible para los resultados de Pytest del backend."""

import inspect


_descriptions = {}


def pytest_collection_modifyitems(items):
    """Recopila la descripción escrita en cada prueba antes de ejecutarla."""
    for item in items:
        description = inspect.getdoc(item.obj) or ""
        if description:
            _descriptions[item.nodeid] = " ".join(description.split())


def pytest_terminal_summary(terminalreporter, exitstatus, config):
    """Imprime un resumen entendible de las pruebas aprobadas."""
    passed = terminalreporter.stats.get("passed", [])
    completed = [
        _descriptions[report.nodeid]
        for report in passed
        if report.nodeid in _descriptions
    ]
    if not completed:
        return

    terminalreporter.write_sep("=", "DESCRIPCIÓN DE PRUEBAS APROBADAS")
    for description in completed:
        terminalreporter.write_line(f"  ✓ {description}")
