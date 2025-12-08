// Botones del menú
const buttons = document.querySelectorAll(".menu-btn");
// Contenedor dinámico
const content = document.getElementById("content");

buttons.forEach(btn => {
  btn.addEventListener("click", () => {

    // Quitar clase activa
    buttons.forEach(b => b.classList.remove("active"));

    // Activar botón presionado
    btn.classList.add("active");

    // Página seleccionada
    const page = btn.getAttribute("data-page");

    switch (page) {
      case "Personal":
        content.innerHTML = "Página de Personal";
        break;

      case "Pacientes":
        content.innerHTML = "Página de Pacientes";
        break;

      case "Seguradoras":
        content.innerHTML = "Página de Seguradoras";
        break;

      case "Reportes":
        content.innerHTML = "Página de Reportes";
        break;

      case "Cerrar":
        content.innerHTML = "Sesión cerrada";
        break;

      default:
        content.innerHTML = "Selecciona una opción del menú.";
    }
  });
});
