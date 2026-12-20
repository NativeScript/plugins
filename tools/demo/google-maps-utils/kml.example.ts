export const placemarks = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
	<Document>
		<name>Australia sample</name>
		<Style id="cityStyle">
			<IconStyle>
				<color>ff1a73e8</color>
				<scale>1.2</scale>
			</IconStyle>
		</Style>
		<Style id="routeStyle">
			<LineStyle>
				<color>ff3543ea</color>
				<width>5</width>
			</LineStyle>
		</Style>
		<Style id="areaStyle">
			<LineStyle>
				<color>ff53a834</color>
				<width>3</width>
			</LineStyle>
			<PolyStyle>
				<color>6653a834</color>
			</PolyStyle>
		</Style>
		<Placemark id="sydney">
			<name>Sydney</name>
			<description>New South Wales</description>
			<styleUrl>#cityStyle</styleUrl>
			<Point>
				<coordinates>151.2093,-33.8688,0</coordinates>
			</Point>
		</Placemark>
		<Placemark id="darwin">
			<name>Darwin</name>
			<description>Northern Territory</description>
			<styleUrl>#cityStyle</styleUrl>
			<Point>
				<coordinates>130.8456,-12.4634,0</coordinates>
			</Point>
		</Placemark>
		<Placemark id="east-coast-route">
			<name>Sydney - Canberra - Melbourne</name>
			<styleUrl>#routeStyle</styleUrl>
			<LineString>
				<tessellate>1</tessellate>
				<coordinates>
					151.2093,-33.8688,0
					149.1300,-35.2809,0
					144.9631,-37.8136,0
				</coordinates>
			</LineString>
		</Placemark>
		<Placemark id="red-centre">
			<name>Red Centre</name>
			<styleUrl>#areaStyle</styleUrl>
			<Polygon>
				<outerBoundaryIs>
					<LinearRing>
						<coordinates>
							129.0,-23.0,0
							135.0,-23.0,0
							135.0,-26.5,0
							129.0,-26.5,0
							129.0,-23.0,0
						</coordinates>
					</LinearRing>
				</outerBoundaryIs>
			</Polygon>
		</Placemark>
	</Document>
</kml>
`;
