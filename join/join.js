// Keep the invitation in the fragment. Only a tap opens the app.
function showInvitation() {
  const code = location.hash.slice(1);
  const valid = !location.search && /^[A-Za-z0-9]{8}$/.test(code);
  const invitation = document.querySelector("#invitation");
  const link = invitation.querySelector("a");
  document.querySelector("#hint").hidden = valid;
  invitation.hidden = !valid;
  invitation.querySelector("code").textContent = valid ? code.toUpperCase() : "";
  if (valid) link.href = "toffee-beta://invite#" + code.toUpperCase();
  else link.removeAttribute("href");
}

showInvitation();
window.addEventListener("hashchange", showInvitation);
