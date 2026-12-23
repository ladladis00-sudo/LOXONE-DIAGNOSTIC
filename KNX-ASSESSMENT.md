# KNX context and diagnostic readings

Miniserver Gen. 1 has a built-in KNX interface; newer installations can use a separate KNX Extension. A status entry labelled KNX/EIB is not evidence that the installation uses KNX, nor that it is connected through Loxone Link. Sources: [KNX introduction](https://www.loxone.com/enen/kb/eibknx-introduction/), [KNX basics](https://www.loxone.com/enen/kb/eibknx-basics/).

The native reader retains `reportedState` for recognized KNX/EIB labels and treats an offline entry as requiring review until use is confirmed. Name recognition is a family hint, not proof of device model or physical wiring. Zero firmware versions do not establish non-use and never suppress another offline device.

The owner may mark KNX as used, unused or unknown for a verified Miniserver identity. Unknown remains a visible context question; used plus reported offline remains a fault indication; unused retains the reported state but does not count as an active installation fault. Ambiguous identities never become confirmed device faults. Local preferences are bounded to 20 identities and contain only a device hash and the fixed usage choice. They are separate from Miniserver configuration and do not send commands. A context edit does not create a new observation timestamp or rewrite saved history.

The home shows PLC, CPU and API latency directly. Expanded check rows show values and explanations instead of interpreting successful reads as healthy hardware. CPU requires explicit percent units, heap fractions retain their unverified free/used semantics, counts do not imply faults, and Miniserver wall time stays separate from phone time. Unknown formats remain visible as unverified values.

Synthetic policy, model and browser tests cover offline KNX with unknown/used/unused context, another real offline device, placeholder firmware, duplicate identity, per-installation preference binding, storage failure, unchanged observation time and numeric readings including zero. No customer projects, addresses or logs are fixtures.
