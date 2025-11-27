import asyncio
from typing import List, Callable


async def bubble_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Bubble Sort implementation with visualization steps"""
    n = len(arr)
    arr = arr.copy()
    
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            await step_callback(arr, [j, j + 1])
            
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swap_callback()
                swapped = True
                await step_callback(arr, [j, j + 1])
        
        if not swapped:
            break
    
    await step_callback(arr, [])
    return arr


async def selection_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Selection Sort implementation with visualization steps"""
    arr = arr.copy()
    n = len(arr)
    
    for i in range(n):
        min_idx = i
        
        for j in range(i + 1, n):
            await step_callback(arr, [min_idx, j])
            
            if arr[j] < arr[min_idx]:
                min_idx = j
        
        if min_idx != i:
            arr[i], arr[min_idx] = arr[min_idx], arr[i]
            swap_callback()
            await step_callback(arr, [i, min_idx])
    
    await step_callback(arr, [])
    return arr


async def insertion_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Insertion Sort implementation with visualization steps"""
    arr = arr.copy()
    
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        
        await step_callback(arr, [i])
        
        while j >= 0 and arr[j] > key:
            await step_callback(arr, [j, j + 1])
            arr[j + 1] = arr[j]
            swap_callback()
            j -= 1
        
        arr[j + 1] = key
        await step_callback(arr, [j + 1])
    
    await step_callback(arr, [])
    return arr


async def merge_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Merge Sort implementation with visualization steps"""
    arr = arr.copy()
    
    async def merge(left: int, mid: int, right: int):
        left_part = arr[left:mid + 1]
        right_part = arr[mid + 1:right + 1]
        
        i = j = 0
        k = left
        
        while i < len(left_part) and j < len(right_part):
            await step_callback(arr, [k])
            
            if left_part[i] <= right_part[j]:
                arr[k] = left_part[i]
                i += 1
            else:
                arr[k] = right_part[j]
                j += 1
            
            swap_callback()
            k += 1
        
        while i < len(left_part):
            arr[k] = left_part[i]
            swap_callback()
            await step_callback(arr, [k])
            i += 1
            k += 1
        
        while j < len(right_part):
            arr[k] = right_part[j]
            swap_callback()
            await step_callback(arr, [k])
            j += 1
            k += 1
    
    async def merge_sort_helper(left: int, right: int):
        if left < right:
            mid = (left + right) // 2
            
            await merge_sort_helper(left, mid)
            await merge_sort_helper(mid + 1, right)
            await merge(left, mid, right)
    
    await merge_sort_helper(0, len(arr) - 1)
    await step_callback(arr, [])
    return arr


async def quick_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Quick Sort implementation with visualization steps"""
    arr = arr.copy()
    
    async def partition(low: int, high: int) -> int:
        pivot = arr[high]
        i = low - 1
        
        for j in range(low, high):
            await step_callback(arr, [j, high])
            
            if arr[j] < pivot:
                i += 1
                arr[i], arr[j] = arr[j], arr[i]
                swap_callback()
                await step_callback(arr, [i, j])
        
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        swap_callback()
        await step_callback(arr, [i + 1, high])
        return i + 1
    
    async def quick_sort_helper(low: int, high: int):
        if low < high:
            pi = await partition(low, high)
            await quick_sort_helper(low, pi - 1)
            await quick_sort_helper(pi + 1, high)
    
    await quick_sort_helper(0, len(arr) - 1)
    await step_callback(arr, [])
    return arr


async def heap_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Heap Sort implementation with visualization steps"""
    arr = arr.copy()
    n = len(arr)
    
    async def heapify(n: int, i: int):
        largest = i
        left = 2 * i + 1
        right = 2 * i + 2
        
        if left < n:
            await step_callback(arr, [largest, left])
            if arr[left] > arr[largest]:
                largest = left
        
        if right < n:
            await step_callback(arr, [largest, right])
            if arr[right] > arr[largest]:
                largest = right
        
        if largest != i:
            arr[i], arr[largest] = arr[largest], arr[i]
            swap_callback()
            await step_callback(arr, [i, largest])
            await heapify(n, largest)
    
    # Build max heap
    for i in range(n // 2 - 1, -1, -1):
        await heapify(n, i)
    
    # Extract elements from heap
    for i in range(n - 1, 0, -1):
        arr[0], arr[i] = arr[i], arr[0]
        swap_callback()
        await step_callback(arr, [0, i])
        await heapify(i, 0)
    
    await step_callback(arr, [])
    return arr


async def radix_sort(arr: List[int], step_callback: Callable, swap_callback: Callable) -> List[int]:
    """Radix Sort implementation with visualization steps"""
    arr = arr.copy()
    
    max_val = max(arr) if arr else 0
    exp = 1
    
    while max_val // exp > 0:
        output = [0] * len(arr)
        count = [0] * 10
        
        # Count occurrences
        for i in range(len(arr)):
            index = (arr[i] // exp) % 10
            count[index] += 1
            await step_callback(arr, [i])
        
        # Cumulative count
        for i in range(1, 10):
            count[i] += count[i - 1]
        
        # Build output array
        for i in range(len(arr) - 1, -1, -1):
            index = (arr[i] // exp) % 10
            output[count[index] - 1] = arr[i]
            count[index] -= 1
            swap_callback()
        
        # Copy output to arr
        for i in range(len(arr)):
            arr[i] = output[i]
            await step_callback(arr, [i])
        
        exp *= 10
    
    await step_callback(arr, [])
    return arr