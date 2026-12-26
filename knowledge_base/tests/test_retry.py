import unittest
from unittest.mock import patch

from app.service import retry_request


class RetryRequestTests(unittest.TestCase):
    def test_exponential_delays_and_bounded_attempts(self):
        operation = unittest.mock.Mock(side_effect=[RuntimeError("temporary")] * 3 + ["ok"])
        with patch("app.service.time.sleep") as sleep:
            result = retry_request(operation, max_attempts=4, base_delay_seconds=1, max_delay_seconds=8)
        self.assertEqual(result, "ok")
        self.assertEqual(operation.call_count, 4)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [1, 2, 4])

    def test_stops_after_max_attempts_and_reraises_last_exception(self):
        operation = unittest.mock.Mock(side_effect=RuntimeError("still failing"))
        with patch("app.service.time.sleep") as sleep:
            with self.assertRaisesRegex(RuntimeError, "still failing"):
                retry_request(operation, max_attempts=3, base_delay_seconds=1, max_delay_seconds=8)
        self.assertEqual(operation.call_count, 3)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [1, 2])

    def test_delay_is_capped(self):
        operation = unittest.mock.Mock(side_effect=[RuntimeError("x")] * 3 + ["ok"])
        with patch("app.service.time.sleep") as sleep:
            retry_request(operation, max_attempts=4, base_delay_seconds=2, max_delay_seconds=3)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [2, 3, 3])


if __name__ == "__main__":
    unittest.main()
