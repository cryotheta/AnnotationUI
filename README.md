# ICD-10 Data Annotation Platform

A refernce template for client-side web application designed to help annotators quickly review clinical notes and assign primary and secondary psychiatric ICD-10 F-codes.

## Preview

![Annotation Platform Preview](images/image.png)
![Annotation Platform Preview](images/image2.png)

## Overview

This tool processes data completely in the browser without requiring a backend server. Features include:
- **Client-Side Processing**: Fast uploading, mapping, and exporting of huge CSV files.
- **Adaptive Mapping**: Dynamically select which columns belong to the UI and the Clinical Text parameters.
- **Configurable F-Codes**: Fully populated dropdowns and checklists mapped to clinical psychiatric diagnostic branches (F01–F99).
- **Navigation Controls**: Pagination and bubbling interface to easily jump to specific row instances or save progress.


To use, simply start an HTTP server (e.g., `python3 -m http.server 8080`) and navigate to your `localhost`.
