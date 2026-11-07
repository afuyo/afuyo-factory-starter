#!/usr/bin/env python3
import argparse


def main():
    parser = argparse.ArgumentParser(description="Build software from a seed.")
    parser.add_argument("--seed", required=True)
    parser.add_argument("--target", required=True)
    parser.parse_args()
    print("Factory is not built yet.")


if __name__ == "__main__":
    main()
