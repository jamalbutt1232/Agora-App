"""Integration: public geo endpoints against MySQL."""
import pytest

from tests.conftest import form_post


@pytest.mark.integration
def test_provinces_cities_city_by_id_chain(client, require_db, sample_geo):
    r = form_post(client, "/auth/provinces", {})
    assert r.status_code == 200
    provinces = r.get_json()
    assert len(provinces) >= 1

    pid = sample_geo["provinceID"]
    r = form_post(client, "/auth/cities", {"provinceID": pid})
    assert r.status_code == 200
    cities = r.get_json()
    assert len(cities) >= 1
    assert any(str(c.get("cityID")) == sample_geo["cityID"] for c in cities)

    r = form_post(client, "/auth/cityById", {"cityID": sample_geo["cityID"]})
    assert r.status_code == 200
    row = r.get_json()
    assert row is not None
    if isinstance(row, list) and row:
        row = row[0]
    assert str(row.get("cityID", row.get("cityId", ""))) == sample_geo["cityID"]
