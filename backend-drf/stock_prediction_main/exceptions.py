from rest_framework.exceptions import Throttled
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None and isinstance(exc, Throttled):
        wait_seconds = exc.wait if exc.wait is not None else 60
        retry_after = max(int(round(float(wait_seconds))), 1)
        response['Retry-After'] = str(retry_after)
        if isinstance(response.data, dict):
            response.data.setdefault('retry_after', retry_after)
    return response