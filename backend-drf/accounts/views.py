from django.shortcuts import render

from .serializers import  UserSerializer
from rest_framework import generics
from django.contrib.auth.mode