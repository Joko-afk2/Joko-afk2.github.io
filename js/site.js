(function () {
  var menuBouton = document.querySelector(".menu-bouton");
  var menu = document.getElementById("menu");
  var correctionBouton = document.querySelector(".correction-lien");
  var panneau = document.getElementById("panneau-mail");
  var tiroirs = document.querySelectorAll(".tiroir-titre");
  var points = document.querySelectorAll(".points");
  var modes = document.querySelectorAll("button[data-mode]");
  var sceneBouton = document.getElementById("scene-switch");
  var mediaJour = window.matchMedia("(prefers-color-scheme: light)");

  document.querySelectorAll("a[href]").forEach(function (lien) {
    var externe = false;
    try {
      var url = new URL(lien.getAttribute("href"), window.location.href);
      externe = (url.protocol === "http:" || url.protocol === "https:") && url.origin !== window.location.origin;
    } catch (erreur) {}
    var pdf = false;
    try {
      pdf = /\.pdf$/i.test(new URL(lien.getAttribute("href"), window.location.href).pathname) && !lien.hasAttribute("download");
    } catch (erreur) {}
    if (externe || pdf) {
      lien.setAttribute("target", "_blank");
      lien.setAttribute("rel", "noopener noreferrer");
    } else {
      lien.removeAttribute("target");
      lien.removeAttribute("rel");
    }
  });

  function afficher(bouton, panneauEl, ouvert) {
    if (!bouton || !panneauEl) {
      return;
    }
    bouton.setAttribute("aria-expanded", ouvert ? "true" : "false");
    if (panneauEl === menu) {
      panneauEl.hidden = false;
      panneauEl.classList.toggle("est-ouvert", ouvert);
      panneauEl.setAttribute("aria-hidden", ouvert ? "false" : "true");
      panneauEl.inert = !ouvert;
      return;
    }
    panneauEl.hidden = !ouvert;
  }

  function estOuvert(bouton) {
    return bouton && bouton.getAttribute("aria-expanded") === "true";
  }

  function fermerFormats() {
    points.forEach(function (bouton) {
      afficher(bouton, document.getElementById(bouton.getAttribute("aria-controls")), false);
    });
  }

  function lireMode() {
    var mode = "appareil";
    try {
      mode = localStorage.getItem("joko-theme") || "appareil";
    } catch (erreur) {}
    if (mode !== "jour" && mode !== "nuit" && mode !== "appareil") {
      return "appareil";
    }
    return mode;
  }

  function themeEffectif(mode) {
    if (mode === "jour") {
      return "jour";
    }
    if (mode === "nuit") {
      return "nuit";
    }
    return mediaJour.matches ? "jour" : "nuit";
  }

  function appliquerMode(mode) {
    var theme = themeEffectif(mode);
    document.documentElement.setAttribute("data-mode", mode);
    document.documentElement.setAttribute("data-theme", theme);
    modes.forEach(function (bouton) {
      var actif = bouton.getAttribute("data-mode") === mode;
      bouton.setAttribute("aria-pressed", actif ? "true" : "false");
      bouton.classList.toggle("est-actif", actif);
    });
    window.dispatchEvent(new Event("themechange"));
  }

  function lireScene() {
    var scene = "on";
    try {
      scene = localStorage.getItem("joko-scene") || "on";
    } catch (erreur) {}
    return scene === "off" ? "off" : "on";
  }

  function appliquerScene(scene) {
    var actif = scene !== "off";
    document.documentElement.classList.toggle("scene-off", !actif);
    if (sceneBouton) {
      sceneBouton.setAttribute("aria-pressed", actif ? "true" : "false");
      sceneBouton.classList.toggle("est-on", actif);
      var texte = sceneBouton.querySelector(".interrupteur-texte");
      if (texte) {
        texte.textContent = actif ? "On" : "Off";
      }
    }
    window.dispatchEvent(new Event("scenechange"));
  }

  appliquerMode(lireMode());
  appliquerScene(lireScene());

  modes.forEach(function (bouton) {
    bouton.addEventListener("click", function (event) {
      event.stopPropagation();
      var mode = bouton.getAttribute("data-mode");
      try {
        localStorage.setItem("joko-theme", mode);
      } catch (erreur) {}
      appliquerMode(mode);
    });
  });

  if (sceneBouton) {
    sceneBouton.addEventListener("click", function (event) {
      event.stopPropagation();
      var scene = lireScene() === "on" ? "off" : "on";
      try {
        localStorage.setItem("joko-scene", scene);
      } catch (erreur) {}
      appliquerScene(scene);
    });
  }

  var onglets = document.querySelectorAll(".ressources-onglets button");
  var groupes = document.querySelectorAll(".groupe-ressources");

  function montrerGroupe(nom) {
    onglets.forEach(function (bouton) {
      var actif = bouton.getAttribute("data-groupe") === nom;
      bouton.classList.toggle("est-actif", actif);
      bouton.setAttribute("aria-pressed", actif ? "true" : "false");
    });
    groupes.forEach(function (groupe) {
      groupe.hidden = groupe.getAttribute("data-groupe") !== nom;
    });
  }

  if (onglets.length) {
    montrerGroupe(onglets[0].getAttribute("data-groupe"));
    onglets.forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        montrerGroupe(bouton.getAttribute("data-groupe"));
      });
    });
  }

  if (mediaJour.addEventListener) {
    mediaJour.addEventListener("change", function () {
      if (lireMode() === "appareil") {
        appliquerMode("appareil");
      }
    });
  }

  if (!menuBouton || !menu) {
    return;
  }

  afficher(menuBouton, menu, false);

  function montrerVue(nom) {
    menu.querySelectorAll(".menu-vue").forEach(function (vue) {
      vue.hidden = vue.getAttribute("data-vue") !== nom;
    });
  }

  menuBouton.addEventListener("click", function (event) {
    event.stopPropagation();
    var ouvert = estOuvert(menuBouton);
    if (!ouvert) {
      montrerVue("choix");
    }
    afficher(menuBouton, menu, !ouvert);
  });

  menu.querySelectorAll("[data-ouvre]").forEach(function (bouton) {
    bouton.addEventListener("click", function (event) {
      event.stopPropagation();
      montrerVue(bouton.getAttribute("data-ouvre"));
    });
  });

  menu.querySelectorAll("a").forEach(function (lien) {
    lien.addEventListener("click", function () {
      afficher(menuBouton, menu, false);
    });
  });

  tiroirs.forEach(function (bouton) {
    var tiroir = document.getElementById(bouton.getAttribute("aria-controls"));
    if (!tiroir) {
      return;
    }
    bouton.addEventListener("click", function (event) {
      event.stopPropagation();
      var ouvert = estOuvert(bouton);
      if (ouvert) {
        fermerFormats();
      }
      afficher(bouton, tiroir, !ouvert);
    });
  });

  points.forEach(function (bouton) {
    var formats = document.getElementById(bouton.getAttribute("aria-controls"));
    bouton.addEventListener("click", function (event) {
      event.stopPropagation();
      var ouvert = estOuvert(bouton);
      fermerFormats();
      afficher(bouton, formats, !ouvert);
    });
  });

  if (correctionBouton && panneau) {
    correctionBouton.addEventListener("click", function (event) {
      event.stopPropagation();
      afficher(correctionBouton, panneau, !estOuvert(correctionBouton));
    });
  }

  document.addEventListener("pointerdown", function (event) {
    if (!estOuvert(menuBouton)) {
      return;
    }
    if (menu.contains(event.target) || menuBouton.contains(event.target)) {
      return;
    }
    afficher(menuBouton, menu, false);
  });

  document.addEventListener("click", function (event) {
    if (estOuvert(menuBouton) && !menu.contains(event.target) && !menuBouton.contains(event.target)) {
      afficher(menuBouton, menu, false);
    }
    points.forEach(function (bouton) {
      var formats = document.getElementById(bouton.getAttribute("aria-controls"));
      if (formats && estOuvert(bouton) && event.target !== bouton && !formats.contains(event.target)) {
        afficher(bouton, formats, false);
      }
    });
    if (
      correctionBouton &&
      panneau &&
      estOuvert(correctionBouton) &&
      event.target !== correctionBouton &&
      !panneau.contains(event.target)
    ) {
      afficher(correctionBouton, panneau, false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") {
      return;
    }
    fermerFormats();
    afficher(menuBouton, menu, false);
    if (correctionBouton && panneau) {
      afficher(correctionBouton, panneau, false);
    }
  });
})();
