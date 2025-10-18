document.getElementById("citySelect").addEventListener("change", async function () {
  const city = this.value;
  const locationSelect = document.getElementById("locationSelect");
  locationSelect.innerHTML = '<option value="">-- Select Location --</option>';
  if (city) {
    const res = await fetch(`/api/locations?city=${encodeURIComponent(city)}`);
    const locations = await res.json();
    locations.forEach(loc => {
      const option = document.createElement("option");
      option.value = loc;
      option.textContent = loc;
      locationSelect.appendChild(option);
    });
  }
});