---
title: Geolocation and Live Maps in AutoCAD
menuTitle: AutoCAD Geolocation
line: Live maps inside the AutoCAD canvas, so a drawing knows where in the world it sits.
meta: Autodesk
order: 4
facts:
  role: Product owner and UX designer
  team: 3 engineers, 2 testers, 2 content writers and 1 researcher
  when: Apr 2012 to Jan 2013
  status: Released as part of AutoCAD 2014
hero:
  image: ./images/autocad-geolocation-hero.webp
  alt: "An AutoCAD window with a live aerial map of a lake shore and town filling the drawing canvas. A red circle and a red marker sit on the map. The Geolocation ribbon tab shows Edit Location, Reorient Marker, Remove Location, Mark Position, Map Aerial and Capture Area. The status bar shows the coordinate system WORLD-MERCATOR."
  caption: "The Geolocation tab and a live Bing aerial map in the AutoCAD 2015 canvas."
callout: Allows users to assign a real-world geographic location to a DWG by using online maps.
---

## The problem

Buildings relate to their surroundings, and services are designed around land use. Architects and builders needed a way to bring that location information into their drawings.

Before AutoCAD 2014, a drawing could store a geographic location, but there was no map to see it on. The location had to be typed in, loaded from a file (e.g. KMZ, KML), or imported from Google Earth, which had to be installed and running.

<figure class="figure" style="max-width: 30rem">

![The AutoCAD 2013 Geographic Location dialog asking how to define the location for the drawing, with three choices: import a .kml or .kmz file, import the current location from Google Earth, or enter the location values.](./images/autocad-geolocation-2013-define.webp)

<figcaption>The AutoCAD 2013 dialog for setting a location.</figcaption>

</figure>

Architects, surveyors, field engineers, planners and maintenance staff use location to:

- study the terrain, how a neighbourhood is built up and the precise dimensions of the site
- simulate the sun's path and shadows
- see the services that run through an area, such as power lines, drainage and water supply

AutoCAD 2014 was the first release with live maps inside the drawing canvas, and I was part of the initiative that made it happen. Over a period of 10 months, I was both the product owner and the UX designer. As product owner I drew up the feature list and worked with engineering, writing and prioritising user stories. I underwent training in Agile methodology, a three-day workshop, and learned the rest on the job. Then I switched to the design view, to look after the long-term design maturity and build workflows that satisfied all the features.

Challenges that needed to be addressed:

**Several coordinate systems had to work together.** Online maps such as Google's and Bing's are drawn with the [Mercator projection](https://en.wikipedia.org/wiki/Mercator_projection). AutoCAD has its own set, the World Coordinate System (WCS) and the User Coordinate System (UCS). If a user brings in a custom coordinate system, that makes four types, and they all need to play well with each other.

**AutoCAD has no fixed unit.** A drawing can treat one unit as a metre, 100 metres or 1,000 metres, and it still works. AutoCAD reads the INSUNITS setting as the default size of a drawing unit, and a different unit can be chosen when the location is set. A map needs the exact unit to render accurately, and it runs out of detail when zoomed in, which a drawing never does. Vector maps hold up better, but their detail is of little use at that scale. Imagine zooming in on the kerb of a road, a patch about one metre square.

**The maps came from a vendor, with conditions of their own.** Bing's terms let the map in a drawing be seen only by someone who is signed in and has accepted the license. A locally saved map also stays as it was unless the user is online and switches the map type, for example between vector and Aerial.

## Research and influences

Our researcher met select architects and civil engineers to find out how they use location data. Some photographed a site and marked the spot on a paper drawing, by approximation. Others used a separate device, a handheld Garmin GPS unit or a phone, for a more precise position.

I also studied how existing products handle maps, trying them out and reading their help: [Google Earth](https://earth.google.com/), ESRI's [ArcGIS](https://www.esri.com/en-us/arcgis/about-arcgis/overview), [Nokia Here Maps](https://en.wikipedia.org/wiki/Here_WeGo), [Wikimapia](https://wikimapia.org/), and online mapping services such as Google and Bing. In Wikimapia, drawing a region on the map with polylines is very intuitive. I already used Nokia and Google Maps to get around, and edited Wikimapia now and then to learn how these things work.

<figure class="figure">

![A satellite map of a reservoir area in Singapore on Wikimapia. A reservoir is outlined as a filled yellow region drawn with polylines, and surrounding places are outlined in white and orange.](./images/autocad-geolocation-wikimapia.png)

<figcaption>Wikimapia, where a reservoir is outlined as a region drawn with polylines. I found the idea very intuitive.</figcaption>

</figure>

I also read up on coordinate systems and how GPS works, including its history and its inherent inaccuracies. Countries have their own coordinate systems, based on local surveys, and it matters how accurately each was measured and where its point of origin sits in relation to the site an architect is plotting.

I walked around construction sites to watch how engineers worked. When I passed their surveying equipment, I noted the brand names and looked them up later, which is how I found out what each device was and what it did, theodolites and laser measuring devices among them. On the pavements nearby there were datum marks, there for anyone to find. They looked like chicken feet pressed into the ground, and that is how I described them to Google, which told me what they were.

A datum mark, also called a [survey marker](https://en.wikipedia.org/wiki/Survey_marker), is an object fixed in the ground to show a point with known coordinates. A surveyor sets up the theodolite over one, or holds the staff on it to read measurements from.

I often saw the chicken foot on the pavements of Singapore. It is a broad arrow, the usual sign of a benchmark, which is a mark with a known height. A surveyor reads the staff on the benchmark and then on a new point, and the difference gives the height of the new point.

<div class="pair">

<figure class="figure">

![A yellow survey theodolite on a red and yellow tripod at a construction site, with four workers in hi-vis vests and tall buildings and cranes out of focus behind.](./images/autocad-geolocation-theodolite.webp)

<figcaption>A theodolite at a construction site.</figcaption>

</figure>

<figure class="figure">

![A datum mark cut into a paved sidewalk: a horizontal bar with three tapering lines fanning out beneath it, with two fallen leaves nearby.](./images/autocad-geolocation-datum-mark.webp)

<figcaption>A datum mark on a sidewalk.</figcaption>

</figure>

</div>

## What I designed

The project had three aims:

- make geographic location a native feature of AutoCAD
- make it simpler to use, for a larger audience
- build intelligence into the drawing from the location data it holds, for example aligning attached files (Xrefs) to each other automatically

For a first version I set limits: one coordinate system per file, no allowance for the curvature of the earth, and a focus on small plots. AutoCAD Map 3D and Civil 3D handle large plots much better, especially the errors that creep in as you move further from the datum mark. Rubbersheeting helps there, and we decided to leave it out of AutoCAD. Several coordinate systems would only complicate things, and again Map 3D and Civil 3D are the better tools for them. If a file in another coordinate system comes in as an Xref, AutoCAD asks the user to pick the one to use from then on, and the location data is transformed from one to the other.

This is what I started from: the AutoCAD 2013 dialog for entering location values.

<figure class="figure" style="max-width: 26rem">

![The AutoCAD 2013 Geographic Location dialog with latitude, longitude and time zone at the top, coordinates and elevation on the left, and on the right a North direction angle field with a compass dial and an Up direction setting.](./images/autocad-geolocation-2013-values.webp)

<figcaption>The AutoCAD 2013 values dialog. The north direction is a typed angle, shown on a compass dial.</figcaption>

</figure>

I took the **GEO command** to add the new functionality of using online maps. In the first draft of the design spec, written early in the project, it opens a single dialog to set a location and, optionally, a coordinate system (if you pick none, AutoCAD chooses an appropriate one from the location), replacing the older dialog. The spec also called for a **Geolocation tab** on the ribbon and a few small commands for the details. I drew the use-case flows and the interface for each as mock-ups in Visio.

<figure class="figure" style="max-width: 34rem">

![A mock-up of the Set Location dialog. A search bar sits above a map and a collapsible side pane, with map type and zoom controls, empty latitude, longitude and time zone fields, a Remove button, Advanced Options, and Save and Cancel buttons.](./images/autocad-geolocation-set-location.png)

<figcaption>My mock-up of the Set Location dialog in its empty state.</figcaption>

</figure>

Inside the dialog, a search bar and the online map sit side by side, and people can set a location five ways:

1. **Click a point on the map** and drop a marker there.
2. **Search by address** and pick one of the numbered results.
3. **Type latitude and longitude.**
4. **Use a GPS device** to find yourself on the map and place the marker there. If you walk away afterwards, the marker stays and your position moves.
5. **Read it from a file or a georeferenced image** (KML, KMZ, GeoTIFF, SHP).

In my design the user presses Save to confirm the location. In the released dialog this became Next, because dropping the marker on the canvas and setting the direction of north complete the step. Choosing a location shortlists the coordinate systems that suit that place, and the user can pick one to apply.

<figure class="figure" style="max-width: 34rem">

![The Set Location dialog with a right-click menu open on the map. The menu offers Drop Marker here, Center Map here, Zoom In and Zoom Out.](./images/autocad-geolocation-drop-marker.webp)

<figcaption>Setting a location by clicking a point: right-click on the map and choose Drop Marker here.</figcaption>

</figure>

<figure class="figure" style="max-width: 34rem">

![The Set Location dialog with a blue pin on the map and a green ring some distance to the north-west of it. Latitude, longitude and time zone are filled in.](./images/autocad-geolocation-gps-moved.webp)

<figcaption>Using a GPS device: the marker stays where it was placed, and the green ring that shows the user's position moves as they walk away.</figcaption>

</figure>

<figure class="figure" style="max-width: 34rem">

![The Set Location dialog after a location is marked. A blue pin sits on the map with a green ring just below it for the user's own position. Latitude 1.299277, longitude 103.788858 and the time zone (GMT +8.0) Kuala Lumpur, Singapore are filled in.](./images/autocad-geolocation-location-set.png)

<figcaption>The same dialog once a location is marked. The map also shows the user's current position, assuming they are at the site.</figcaption>

</figure>

After the dialog, the user marks the location on the canvas and then sets the direction of north, so that the map can render. Both can be changed later.

<figure class="figure" style="max-width: 34rem">

![The AutoCAD canvas with a crosshair and a prompt beside it: Select a point for the location, followed by three boxes for the X, Y and Z values.](./images/autocad-geolocation-canvas-point.webp)

<figcaption>AutoCAD then asks for a point on the canvas to place the location.</figcaption>

</figure>

In AutoCAD 2013 and AutoCAD Map 3D 2013, the direction of north is set by typing an angle in degrees. That works, but I found it limiting, as it assumes an axis that people have no way of seeing. In AutoCAD 2014 you can still type the angle from the X axis, or plot a point on the canvas to point to north. A line stretches from the geographic marker (the datum marker) to the pointer, and the north arrowhead sits where you click, facing away from the marker.

<figure class="figure" style="max-width: 34rem">

![The AutoCAD canvas with a crosshair at the end of a dashed line that runs back towards the geographic marker, and a prompt beside it: Specify the north direction angle, with 90 as the default value.](./images/autocad-geolocation-north-click.webp)

<figcaption>Setting north by clicking: a dashed line follows the pointer from the marker.</figcaption>

</figure>

Once the location is set, the drop-down on the Geolocation tab shows its coordinates. In my mock-up it also showed the address, which Bing could match for some places. That part did not ship.

<figure class="figure" style="max-width: 24rem">

![The Geolocation tab of the AutoCAD ribbon once a location is set. The drop-down shows the coordinates 1.299277, 103.788858 with a button beside it, and a panel below shows the address: 3, Fusionopolis View, INSEAD Asia Campus, Singapore Institute, Singapore.](./images/autocad-geolocation-ribbon-set.png)

<figcaption>My mock-up of the Geolocation tab once a location is set for the file: the coordinates and the address.</figcaption>

</figure>

The file stores the latitude and longitude, the coordinate system, the direction of north and the point marked on the canvas. That point is what an Xref with location data uses to orient itself. The map reacts like any other drawing object when panned or zoomed. It cannot draw itself without an internet connection, so offline maps are not supported. Working offline needs a captured map area, which came in the next release, and the location information is not affected.

## The catch with maps

A live map from a vendor comes with conditions, and I had to design for them. Users need to be online and signed in to Autodesk 360, and to accept the Bing license the first time. The tool can show the map in the dialog to anyone, so people can see its value, but the drawing shows it only after they sign in and accept the terms. Map views run on free preview credits. When the balance runs low they are alerted, and when it runs out they can buy more. I drew a flow chart to cover every case.

<figure class="figure flow">

<div class="flow-scroll" tabindex="0" role="group" aria-label="Flow chart, scrolls sideways on narrow screens"><svg viewBox="0 0 600 765" role="img" aria-labelledby="flow-t flow-d" xmlns="http://www.w3.org/2000/svg"><title id="flow-t">Flow chart: setting a location from the map</title><desc id="flow-d">Starting from setting a location from the map. If the user is offline, the offline Set Location dialog is shown. If online but not signed in to Autodesk 360, the user is prompted to sign in, and if they decline, the map is shown in the dialog only, then the online dialog. If signed in and it is the first time, the user is asked to accept the Bing license, and if they decline, the map is shown in the dialog only. Then the credit balance decides: credits left shows an alert if the balance is low, then the online dialog, and none left shows an alert with an offer to buy more, then the offline dialog. Both dialogs lead to the end.</desc><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ah"/></marker></defs><path d="M290,50 V75" class="e" marker-end="url(#ah)"/><path d="M290,145 V165" class="e" marker-end="url(#ah)"/><text x="298" y="159" class="l" text-anchor="start">Yes</text><path d="M362,110 H578 V655 H552" class="e" marker-end="url(#ah)"/><text x="376" y="103" class="l" text-anchor="middle">No</text><path d="M218,200 H172" class="e" marker-end="url(#ah)"/><text x="195" y="193" class="l" text-anchor="middle">No</text><path d="M290,235 V345" class="e" marker-end="url(#ah)"/><text x="298" y="249" class="l" text-anchor="start">Yes</text><path d="M100,224 V255" class="e" marker-end="url(#ah)"/><path d="M172,290 H290" class="e" marker-end="url(#ah)"/><text x="231" y="283" class="l" text-anchor="middle">Yes</text><path d="M100,325 V356" class="e" marker-end="url(#ah)"/><text x="92" y="349" class="l" text-anchor="end">No</text><path d="M100,404 V655 H218" class="e" marker-end="url(#ah)"/><path d="M362,380 H408" class="e" marker-end="url(#ah)"/><text x="385" y="373" class="l" text-anchor="middle">Yes</text><path d="M480,415 V427 H292" class="e" marker-end="url(#ah)"/><text x="488" y="426" class="l" text-anchor="start">Yes</text><path d="M480,345 V335 H298 a8,8 0 0 0 -16,0 H100" class="e"/><text x="488" y="339" class="l" text-anchor="start">No</text><path d="M290,415 V460" class="e" marker-end="url(#ah)"/><text x="282" y="454" class="l" text-anchor="end">No</text><path d="M290,530 V551" class="e" marker-end="url(#ah)"/><text x="298" y="539" class="l" text-anchor="start">Yes</text><path d="M362,495 H408" class="e" marker-end="url(#ah)"/><text x="385" y="488" class="l" text-anchor="middle">No</text><path d="M290,599 V631" class="e" marker-end="url(#ah)"/><path d="M480,519 V631" class="e" marker-end="url(#ah)"/><path d="M290,679 V715" class="e" marker-end="url(#ah)"/><path d="M480,679 V735 H352" class="e" marker-end="url(#ah)"/><rect x="228" y="10" width="124" height="40" rx="20" class="n"/><text text-anchor="middle"><tspan x="290" y="27">Set location</tspan><tspan x="290" y="42">from the map</tspan></text><polygon points="290,75 362,110 290,145 218,110" class="n"/><text text-anchor="middle"><tspan x="290" y="107">Is the user</tspan><tspan x="290" y="122">online?</tspan></text><polygon points="290,165 362,200 290,235 218,200" class="n"/><text text-anchor="middle"><tspan x="290" y="197">Signed in to</tspan><tspan x="290" y="212">Autodesk 360?</tspan></text><rect x="28" y="176" width="144" height="48" class="n"/><text text-anchor="middle"><tspan x="100" y="197">Prompt to</tspan><tspan x="100" y="212">sign in</tspan></text><polygon points="100,255 172,290 100,325 28,290" class="n"/><text text-anchor="middle"><tspan x="100" y="287">Did the user</tspan><tspan x="100" y="302">sign in?</tspan></text><rect x="28" y="356" width="144" height="48" class="n"/><text text-anchor="middle"><tspan x="100" y="377">Map shown in</tspan><tspan x="100" y="392">the dialog only</tspan></text><polygon points="290,345 362,380 290,415 218,380" class="n d"/><text text-anchor="middle"><tspan x="290" y="377">First time</tspan><tspan x="290" y="392">using maps?</tspan></text><polygon points="480,345 552,380 480,415 408,380" class="n d"/><text text-anchor="middle"><tspan x="480" y="377">Accept the</tspan><tspan x="480" y="392">Bing license?</tspan></text><polygon points="290,460 362,495 290,530 218,495" class="n d"/><text text-anchor="middle"><tspan x="290" y="492">Credits</tspan><tspan x="290" y="507">left?</tspan></text><rect x="408" y="471" width="144" height="48" class="n d"/><text text-anchor="middle"><tspan x="480" y="492">Alert the user,</tspan><tspan x="480" y="507">offer to buy credits</tspan></text><rect x="218" y="551" width="144" height="48" class="n d"/><text text-anchor="middle"><tspan x="290" y="572">Alert the user if</tspan><tspan x="290" y="587">the balance is low</tspan></text><rect x="218" y="631" width="144" height="48" class="n s"/><text text-anchor="middle"><tspan x="290" y="652">Show the online</tspan><tspan x="290" y="667">Set Location dialog</tspan></text><rect x="408" y="631" width="144" height="48" class="n s"/><text text-anchor="middle"><tspan x="480" y="652">Show the offline</tspan><tspan x="480" y="667">Set Location dialog</tspan></text><rect x="228" y="715" width="124" height="40" rx="20" class="n"/><text text-anchor="middle"><tspan x="290" y="739.5">End</tspan></text><rect x="412" y="22" width="26" height="16" class="n d"/><text x="446" y="34.5" class="k" text-anchor="start">Depends on Bing's terms</text></svg></div>

<figcaption>My flow chart for the map conditions. Dashed outlines are the steps that depend on Bing's terms.</figcaption>

</figure>

## Where it stands today

AutoCAD 2014 shipped about 90% of what I designed. The Set Location dialog follows my design. The part left out is the address on the Geolocation tab. I continued to discuss the feature with users on the official AutoCAD forums, gathering their feedback and suggestions, which I then used to write the next set of user stories.

The next release, AutoCAD 2015, added Capture Area (the GEOMAPIMAGE command). It embeds a static snapshot of the live map in the drawing, which made it possible to print the map and to view it offline.

Later releases changed the feature set very little. For more focused map work, Autodesk recommends AutoCAD Map 3D or Civil 3D. Every major release also updates the coordinate system library (CS-Map), adding newer regional datums, updated country-specific projections and modern survey standards.

The AutoCAD 2015 online help lists all the commands for the feature: [Commands for Working with Geographic Locations](https://help.autodesk.com/view/ACD/2015/ENU/?guid=GUID-E4639C5E-2D49-4234-961A-29D5D98744AE).
