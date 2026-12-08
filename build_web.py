from pathlib import Path
root=Path(__file__).resolve().parent
html=(root/'template.html').read_text(encoding='utf-8').replace('/*AUDIT_CORE*/',(root/'audit.js').read_text(encoding='utf-8')).replace('/*HISTORY_CORE*/',(root/'history.js').read_text(encoding='utf-8')).replace('/*COMMUNICATION_CORE*/',(root/'communication.js').read_text(encoding='utf-8')).replace('/*DASHBOARD_CORE*/',(root/'dashboard.js').read_text(encoding='utf-8')).replace('/*MONITOR_CORE*/',(root/'monitor.js').read_text(encoding='utf-8')).replace('/*ENERGY_CORE*/',(root/'energy.js').read_text(encoding='utf-8')).replace('/*REPORT_CORE*/',(root/'report.js').read_text(encoding='utf-8')).replace('/*SENSOR_CORE*/',(root/'sensor.js').read_text(encoding='utf-8')).replace('/*TRIAGE_CORE*/',(root/'triage.js').read_text(encoding='utf-8'))
(root/'app/src/main/assets/index.html').write_text(html,encoding='utf-8')
(root/'LOXONE-DIAGNOSTIC-0.19.html').write_text(html,encoding='utf-8')
