#!/usr/bin/env python3
import argparse


def main():
    parser = argparse.ArgumentParser(description="Run the software factory.")
    parser.add_argument("--seed", required=True)
    parser.add_argument("--target", required=True)
    parser.parse_args()
    print("Factory not built yet.")


if __name__ == "__main__":
    main()
