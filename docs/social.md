# Social

## LinkedIn — English

A meteor only gets an orbit when two cameras in different places see it.

The Global Meteor Network is 1,431 volunteer cameras in 46 countries (October 2026). Each one uploads every night, but nobody sees the network: which camera works alone, which partner your orbits rest on, who stopped last month and who lost what.

So I built Second Witness for the Relate by Neo4j Hackathon, and it is in production:

🔭 Every number is real: GMN's public trajectory files, refreshed twice a day, with trajectory IDs you can check on GMN's meteor map.
📬 Live since December 6, when I announced it on GMN's mailing list, and camera operators already use it and write about it:
• "an excellent tool" · "looks cool as well"
• an operator in Brazil asked how the "lost a partner" tag works, and the answer went onto the page
• a UK coordinator is suggesting it to operators in sparsely covered areas
• in Spain, a neighbour wrote "Nice to put a name to local stations"; the new camera he aimed toward that operator's has shared 72 meteors with his two cameras in its first two weeks

Under the hood: one single-file Relate graph store, and the same 16 Cypher queries running in the browser (WebAssembly), in the relate CLI and in an MCP server for AI agents.

▶️ Demo (2 min): https://youtu.be/BVPfpp1St1o
🌍 Try it: https://gmassello.github.io/second-witness/
💻 Code (MIT): https://github.com/gmassello/second-witness

Thanks to the GMN operators and coordinators who tried it and wrote back.

#Neo4j #GraphDatabase #Cypher #CitizenScience #Astronomy #OpenData #MCP #Hackathon

## LinkedIn — Español

Un meteoro solo tiene órbita cuando lo ven dos cámaras desde lugares distintos.

La Global Meteor Network son 1.431 cámaras voluntarias en 46 países (octubre de 2026). Cada una sube sus datos todas las noches, pero nadie ve la red: qué cámara trabaja sola, de qué compañera dependen tus órbitas, quién dejó de funcionar el mes pasado y quién perdió qué.

Por eso construí Second Witness para el Relate by Neo4j Hackathon, y está en producción:

🔭 Todos los números son reales: los archivos públicos de trayectorias de GMN, actualizados dos veces por día, con IDs de trayectoria que se pueden comprobar en el mapa de meteoros de GMN.
📬 Está publicada desde el 6 de diciembre, cuando la anuncié en la lista de correo de GMN, y los operadores de cámaras ya la usan y la comentan:
• "una herramienta excelente" · "además se ve muy bien"
• un operador de Brasil preguntó cómo funciona la etiqueta "perdió un compañero", y la respuesta quedó en la página
• un coordinador del Reino Unido la está recomendando a operadores de zonas con poca cobertura
• en España, un vecino escribió que era lindo ponerles nombre a las estaciones locales; la cámara nueva que orientó hacia las de ese operador ya compartió 72 meteoros con ellas en sus primeras dos semanas

Por dentro: un único archivo de grafo Relate, y las mismas 16 consultas Cypher corriendo en el navegador (WebAssembly), en el CLI de relate y en un servidor MCP para agentes de IA.

▶️ Demo (2 min): https://youtu.be/BVPfpp1St1o
🌍 Probala: https://gmassello.github.io/second-witness/
💻 Código (MIT): https://github.com/gmassello/second-witness

Gracias a los operadores y coordinadores de GMN que la probaron y respondieron.

#Neo4j #GraphDatabase #Cypher #CienciaCiudadana #Astronomía #OpenData #MCP #Hackathon

## Image
`video/out/thumb.png` (the opening frame: the meteor, the two cameras, the orbit and the title), or `docs/screenshots/2-station-es001g.png`.
