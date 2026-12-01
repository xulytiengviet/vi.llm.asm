; MIT: Long Ngo Vietnamese extension. Minimal Multiboot 1 payload, not a general OS.
bits 32
section .multiboot progbits alloc align=4
dd 0x1badb002, 0x00000003, -(0x1badb002+3)
section .text
global _start
extern kmain
_start:
    cli
    cmp eax,0x2badb002
    jne halt32
    mov esp,stack_top
    cld
    mov edi,pml4
    xor eax,eax
    mov ecx,3072
    rep stosd
    mov eax,pdpt
    or eax,3
    mov [pml4],eax
    mov eax,pd
    or eax,3
    mov [pdpt],eax
    xor ecx,ecx
.map:
    mov eax,ecx
    shl eax,21
    or eax,0x83
    mov [pd+ecx*8],eax
    inc ecx
    cmp ecx,512
    jb .map
    mov eax,cr4
    or eax,0x620
    mov cr4,eax
    mov eax,pml4
    mov cr3,eax
    mov ecx,0xc0000080
    rdmsr
    or eax,0x100
    wrmsr
    mov eax,cr0
    and eax,0xfffffff3
    or eax,0x80000002
    mov cr0,eax
    lgdt [gdtr]
    jmp 0x08:long_entry
halt32:
    hlt
    jmp halt32
bits 64
long_entry:
    mov ax,0x10
    mov ds,ax
    mov es,ax
    mov ss,ax
    xor eax,eax
    mov fs,ax
    mov gs,ax
    lea rsp,[rel stack_top]
    and rsp,-16
    fninit
    call kmain
.halt:
    cli
    hlt
    jmp .halt
section .rodata
align 8
gdt: dq 0,0x00af9a000000ffff,0x00cf92000000ffff
gdtr: dw $-gdt-1
dd gdt
section .bss
align 4096
pml4: resb 4096
pdpt: resb 4096
pd: resb 4096
align 16
stack: resb 65536
stack_top:
section .note.GNU-stack noalloc noexec nowrite progbits
