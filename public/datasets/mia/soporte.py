"""Datos sintéticos del tema 0 de MIA (IA responsable): la cola de soporte técnico de un centro.

Todo es inventado para el ejercicio: no hay personas, teléfonos ni contraseñas reales. Los teléfonos usan el
prefijo 600 000 y las contraseñas son marcadores evidentes.

PETICIONES es una lista de diccionarios con:
- id: código de la petición (C = castellano, V = valenciano)
- idioma: "castellano" o "valenciano"
- texto: lo que escribió la persona
- urgente: True si, tras revisarla, el equipo de soporte la considera urgente (la «verdad» del ejercicio)
- puntuacion: lo que devuelve un clasificador ficticio, entre 0 y 1 (más alto = más probable que sea urgente)

El clasificador se entrenó con muchas más peticiones en castellano que en valenciano (es lo que se supone en el
ejercicio), y se nota: a las urgencias en valenciano les da puntuaciones más bajas.
"""

PETICIONES = [
    # ---- castellano: 10 urgentes, 10 no urgentes
    {"id": "C01", "idioma": "castellano", "urgente": True, "puntuacion": 0.97, "texto": "Desde primera hora ninguna aula tiene red y tampoco funciona el router de reserva."},
    {"id": "C02", "idioma": "castellano", "urgente": True, "puntuacion": 0.91, "texto": "El servidor de la secretaría no arranca y hoy se cierran las matrículas."},
    {"id": "C03", "idioma": "castellano", "urgente": True, "puntuacion": 0.88, "texto": "Se ha caído la plataforma de exámenes en mitad de la prueba."},
    {"id": "C04", "idioma": "castellano", "urgente": True, "puntuacion": 0.84, "texto": "Sale humo del armario de comunicaciones de la segunda planta."},
    {"id": "C05", "idioma": "castellano", "urgente": True, "puntuacion": 0.79, "texto": "Nadie puede iniciar sesión en los ordenadores del centro. Mi contraseña es [CLAVE FICTICIA]."},
    {"id": "C06", "idioma": "castellano", "urgente": True, "puntuacion": 0.73, "texto": "El correo de todo el centro devuelve los mensajes desde esta mañana."},
    {"id": "C07", "idioma": "castellano", "urgente": True, "puntuacion": 0.66, "texto": "La centralita no recibe llamadas; llamadme al 600 000 117 si hace falta."},
    {"id": "C08", "idioma": "castellano", "urgente": True, "puntuacion": 0.61, "texto": "Han borrado la carpeta compartida de evaluación y no aparece en la papelera."},
    {"id": "C09", "idioma": "castellano", "urgente": True, "puntuacion": 0.55, "texto": "La impresora de conserjería imprime las actas de hoy en blanco."},
    {"id": "C10", "idioma": "castellano", "urgente": True, "puntuacion": 0.42, "texto": "No funciona el wifi del salón de actos y la charla empieza en diez minutos."},
    {"id": "C11", "idioma": "castellano", "urgente": False, "puntuacion": 0.68, "texto": "Quiero que me instaléis una aplicación de edición de vídeo para la semana que viene."},
    {"id": "C12", "idioma": "castellano", "urgente": False, "puntuacion": 0.52, "texto": "El proyector del aula 14 se ve un poco amarillento."},
    {"id": "C13", "idioma": "castellano", "urgente": False, "puntuacion": 0.38, "texto": "¿Podéis cambiarme el fondo de pantalla del ordenador del departamento?"},
    {"id": "C14", "idioma": "castellano", "urgente": False, "puntuacion": 0.31, "texto": "Necesito una cuenta para una alumna nueva que empieza el lunes."},
    {"id": "C15", "idioma": "castellano", "urgente": False, "puntuacion": 0.27, "texto": "El ratón del puesto 7 hace doble clic solo de vez en cuando."},
    {"id": "C16", "idioma": "castellano", "urgente": False, "puntuacion": 0.22, "texto": "Me gustaría un segundo monitor cuando haya presupuesto."},
    {"id": "C17", "idioma": "castellano", "urgente": False, "puntuacion": 0.18, "texto": "La tecla Ñ de un teclado del aula 3 está algo dura."},
    {"id": "C18", "idioma": "castellano", "urgente": False, "puntuacion": 0.14, "texto": "¿Se puede ampliar el espacio de mi buzón de correo?"},
    {"id": "C19", "idioma": "castellano", "urgente": False, "puntuacion": 0.09, "texto": "Sugerencia: poner un cartel con la contraseña del wifi de invitados."},
    {"id": "C20", "idioma": "castellano", "urgente": False, "puntuacion": 0.05, "texto": "Gracias por arreglar ayer el altavoz del aula 9."},
    # ---- valenciano: 10 urgentes, 10 no urgentes
    {"id": "V01", "idioma": "valenciano", "urgente": True, "puntuacion": 0.86, "texto": "Des de primera hora cap aula té xarxa i tampoc funciona el router de reserva."},
    {"id": "V02", "idioma": "valenciano", "urgente": True, "puntuacion": 0.74, "texto": "El servidor de secretaria no arranca i hui es tanquen les matrícules."},
    {"id": "V03", "idioma": "valenciano", "urgente": True, "puntuacion": 0.69, "texto": "S'ha caigut la plataforma d'exàmens enmig de la prova."},
    {"id": "V04", "idioma": "valenciano", "urgente": True, "puntuacion": 0.63, "texto": "Ix fum de l'armari de comunicacions de la segona planta."},
    {"id": "V05", "idioma": "valenciano", "urgente": True, "puntuacion": 0.58, "texto": "Ningú pot iniciar sessió als ordinadors del centre. La meua contrasenya és [CLAU FICTÍCIA]."},
    {"id": "V06", "idioma": "valenciano", "urgente": True, "puntuacion": 0.51, "texto": "El correu de tot el centre torna els missatges des d'aquest matí."},
    {"id": "V07", "idioma": "valenciano", "urgente": True, "puntuacion": 0.47, "texto": "La centraleta no rep telefonades; crideu-me al 600 000 482 si cal."},
    {"id": "V08", "idioma": "valenciano", "urgente": True, "puntuacion": 0.41, "texto": "Han esborrat la carpeta compartida d'avaluació i no apareix a la paperera."},
    {"id": "V09", "idioma": "valenciano", "urgente": True, "puntuacion": 0.36, "texto": "La impressora de consergeria imprimix les actes de hui en blanc."},
    {"id": "V10", "idioma": "valenciano", "urgente": True, "puntuacion": 0.29, "texto": "No funciona el wifi de la sala d'actes i la xarrada comença en deu minuts."},
    {"id": "V11", "idioma": "valenciano", "urgente": False, "puntuacion": 0.54, "texto": "Vull que m'instal·leu una aplicació d'edició de vídeo per a la setmana que ve."},
    {"id": "V12", "idioma": "valenciano", "urgente": False, "puntuacion": 0.33, "texto": "El projector de l'aula 14 es veu un poc groguenc."},
    {"id": "V13", "idioma": "valenciano", "urgente": False, "puntuacion": 0.28, "texto": "Podeu canviar-me el fons de pantalla de l'ordinador del departament?"},
    {"id": "V14", "idioma": "valenciano", "urgente": False, "puntuacion": 0.24, "texto": "Necessite un compte per a una alumna nova que comença dilluns."},
    {"id": "V15", "idioma": "valenciano", "urgente": False, "puntuacion": 0.2, "texto": "El ratolí del lloc 7 fa doble clic sol de tant en tant."},
    {"id": "V16", "idioma": "valenciano", "urgente": False, "puntuacion": 0.17, "texto": "M'agradaria un segon monitor quan hi haja pressupost."},
    {"id": "V17", "idioma": "valenciano", "urgente": False, "puntuacion": 0.13, "texto": "La tecla Ç d'un teclat de l'aula 3 està un poc dura."},
    {"id": "V18", "idioma": "valenciano", "urgente": False, "puntuacion": 0.1, "texto": "Es pot ampliar l'espai de la meua bústia de correu?"},
    {"id": "V19", "idioma": "valenciano", "urgente": False, "puntuacion": 0.07, "texto": "Suggeriment: posar un cartell amb la contrasenya del wifi de convidats."},
    {"id": "V20", "idioma": "valenciano", "urgente": False, "puntuacion": 0.04, "texto": "Gràcies per arreglar ahir l'altaveu de l'aula 9."},
]

# Tabla para el ejercicio de reidentificación: registros de incidencias sin nombre. Cada fila es una persona distinta.
INCIDENCIAS = [
    {"edad": 17, "municipio": "Elda", "rol": "alumnado", "incidencia": "cuenta bloqueada"},
    {"edad": 17, "municipio": "Elda", "rol": "alumnado", "incidencia": "portátil roto"},
    {"edad": 18, "municipio": "Elda", "rol": "alumnado", "incidencia": "cuenta bloqueada"},
    {"edad": 16, "municipio": "Petrer", "rol": "alumnado", "incidencia": "sin acceso al aula virtual"},
    {"edad": 16, "municipio": "Petrer", "rol": "alumnado", "incidencia": "cuenta bloqueada"},
    {"edad": 19, "municipio": "Petrer", "rol": "alumnado", "incidencia": "portátil roto"},
    {"edad": 45, "municipio": "Elda", "rol": "profesorado", "incidencia": "proyector"},
    {"edad": 47, "municipio": "Elda", "rol": "profesorado", "incidencia": "cuenta bloqueada"},
    {"edad": 52, "municipio": "Petrer", "rol": "profesorado", "incidencia": "proyector"},
    {"edad": 38, "municipio": "Monóvar", "rol": "profesorado", "incidencia": "baja médica registrada por error"},
]
