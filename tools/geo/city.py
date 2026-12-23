import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch import cached, R, BBOX
import json

url = "https://smgis.sanmarcostx.gov/arcgis/rest/services/Planning/PlanningFeatures/MapServer/"


def gather():
    cached(
        "arba.json",
        url + "23/query",
        params=dict(
            f="geojson", where="FULLADDR LIKE '1980%AQUA%'", outFields="FULLADDR,YEARBUILT", outSR=4326
        ),
    )
    params = dict(
        f="geojson",
        geometry=BBOX,
        inSR=4326,
        outSR=4326,
        geometryType="esriGeometryEnvelope",
        spatialRel="esriSpatialRelIntersects",
        outFields="OBJECTID,NAME,CATEGORY,SUBCAT,BUILDINGNUM,NOSTORIES,HEIGHT",
        orderByFields="OBJECTID",
        resultRecordCount=1000,
    )
    offset = 0
    while True:
        data = json.loads(
            cached(
                "city%d.json" % offset, url + "22/query", params=dict(params, resultOffset=offset)
            ).read_bytes()
        )
        print(offset, len(data["features"]), flush=True)
        if len(data["features"]) < 1000:
            break
        offset += 1000


if __name__ == "__main__":
    gather()
