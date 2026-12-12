// The release script appends a ZIP containing the extension and setup files.
package main

import (
	"archive/zip"
	"bufio"
	"crypto/sha256"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

const runtimeURL = "https://github.com/astral-sh/python-build-standalone/releases/download/20261211/cpython-3.12.16%2B20261211-x86_64-pc-windows-msvc-install_only_stripped.tar.gz"
const digest = "7e10570ab4d0c7b21560f86ddf8b2214f4192a9ec4428c57b8250adab68755cd"

func run(binary string, args ...string) error {
	cmd := exec.Command(binary, args...)
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	return cmd.Run()
}

func extract(exe, dir string) error {
	reader, err := zip.OpenReader(exe)
	if err != nil {
		return err
	}
	defer reader.Close()
	for _, file := range reader.File {
		name := filepath.FromSlash(file.Name)
		if !filepath.IsLocal(name) || !file.Mode().IsRegular() {
			return fmt.Errorf("invalid file %q", name)
		}
		path := filepath.Join(dir, name)
		if err = os.MkdirAll(filepath.Dir(path), 0700); err != nil {
			return err
		}
		data, err := fs.ReadFile(&reader.Reader, file.Name)
		if err != nil {
			return err
		}
		if err = os.WriteFile(path, data, 0600); err != nil {
			return err
		}
	}
	return nil
}

func install(exe string) error {
	local, system := os.Getenv("LOCALAPPDATA"), os.Getenv("SystemRoot")
	if !filepath.IsAbs(local) || !filepath.IsAbs(system) {
		return fmt.Errorf("missing Windows folders")
	}
	base := filepath.Join(local, "StreamCatch")
	if err := os.MkdirAll(base, 0700); err != nil {
		return err
	}
	dir, err := os.MkdirTemp(base, "engine-")
	if err != nil {
		return err
	}
	defer func() {
		if _, err := os.Stat(filepath.Join(dir, "installed")); os.IsNotExist(err) {
			os.RemoveAll(dir)
		}
	}()
	if err = extract(exe, dir); err != nil {
		return err
	}
	fmt.Println("StreamCatch  1/3  Downloading Python...")
	archive := filepath.Join(dir, "runtime.tgz")
	if err = run(filepath.Join(system, "System32", "curl.exe"), "-fL", "--proto", "=https", "--proto-redir", "=https", "--connect-timeout", "30", "--max-time", "600", "--retry", "2", "-o", archive, runtimeURL); err != nil {
		return err
	}
	data, err := os.ReadFile(archive)
	if err != nil {
		return err
	}
	if fmt.Sprintf("%x", sha256.Sum256(data)) != digest {
		return fmt.Errorf("SHA-256 mismatch")
	}
	if err = run(filepath.Join(system, "System32", "tar.exe"), "-xzf", archive, "-C", dir); err != nil {
		return err
	}
	os.Remove(archive)
	return run(filepath.Join(dir, "python", "python.exe"), "-I", filepath.Join(dir, "native", "setup.py"), dir, exe)
}

func main() {
	exe, err := os.Executable()
	if err != nil {
		os.Exit(1)
	}
	if strings.EqualFold(filepath.Base(exe), "StreamCatchHost.exe") {
		dir := filepath.Dir(exe)
		// Chrome speaks binary protocol over stdin / stdout. Keep this path silent.
		if err = run(filepath.Join(dir, "python", "python.exe"), "-I", filepath.Join(dir, "host.py")); err != nil {
			os.Exit(1)
		}
		return
	}
	if err = install(exe); err != nil {
		fmt.Fprintln(os.Stderr, "StreamCatch setup failed:", err, "\nPress Enter to close.")
		if os.Getenv("STREAMCATCH_NO_OPEN") != "1" {
			bufio.NewReader(io.LimitReader(os.Stdin, 1024)).ReadString('\n')
		}
		os.Exit(1)
	}
}
